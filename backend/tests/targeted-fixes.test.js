import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Set synthetic configuration before loading any application modules.
process.env.DOTENV_CONFIG_PATH = fileURLToPath(new URL('./nonexistent.env', import.meta.url));
process.env.NODE_ENV = 'test';
process.env.DISABLE_RATE_LIMIT = 'true';
process.env.MONGO_URI = 'invalid-test-uri';
process.env.ACCESS_TOKEN_SECRET = 'synthetic-access-secret';
process.env.REFRESH_TOKEN_SECRET = 'synthetic-refresh-secret';
process.env.ACCESS_TOKEN_EXPIRY = '15m';
process.env.REFRESH_TOKEN_EXPIRY = '7d';
process.env.OLLAMA_MODEL = 'test-generation';
process.env.OLLAMA_EMBEDDING_MODEL = 'test-embedding';

const aiRequests = [];
const ai = http.createServer(async (req, res) => {
    let raw = '';
    for await (const part of req) raw += part;
    aiRequests.push({ path: req.url, body: JSON.parse(raw) });
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(req.url === '/api/embed'
        ? { embeddings: [[1, 0]] }
        : { response: JSON.stringify({ title: 'Test', summary: 'Test', category: 'Test', resolution_path: ['Test'], suggested_assignee: 'Staff' }) }));
});
ai.listen(0, '127.0.0.1');
await once(ai, 'listening');
process.env.OLLAMA_HOST = `http://127.0.0.1:${ai.address().port}`;
after(() => new Promise(resolve => ai.close(resolve)));

const { default: mongoose } = await import('mongoose');
mongoose.set('bufferCommands', false);
const { default: User } = await import('../models/user.js');
const { default: Ticket } = await import('../models/ticket.js');
const { default: Comment } = await import('../models/comment.js');
const { default: Scope } = await import('../models/scope.js');
const { default: HistoryLog } = await import('../models/history-log.js');
const { default: nodemailer } = await import('nodemailer');
const { default: bcrypt } = await import('bcryptjs');
const { OAuth2Client } = await import('google-auth-library');
const auth = await import('../controllers/auth.controller.js');
const profile = await import('../controllers/profile.controller.js');
const tickets = await import('../controllers/ticket.controller.js');
const { createAssignee } = await import('../controllers/assignee.controller.js');
const { generateRefreshToken } = await import('../utils/token.js');
const { ticketToEmbeddingText, computeEmbedding } = await import('../services/embedding.service.js');
const { createDraftTicketAI, mergeDraftTicketsAI } = await import('../services/ollama.service.js');
const { default: app } = await import('../app.js');

function staff() {
    return new User({ name: 'Staff', email: 'staff@example.invalid', role: 'assignee',
        password: 'synthetic-hash', refreshTokens: ['synthetic-refresh'], avatar: 'test-avatar' });
}
function response() {
    return { statusCode: 200, cookies: {}, status(n) { this.statusCode = n; return this; },
        json(value) { this.body = JSON.parse(JSON.stringify(value)); return this; },
        cookie(name, value) { this.cookies[name] = value; return this; },
        clearCookie(name) { delete this.cookies[name]; return this; } };
}
function query(value, selected = []) {
    return { select(fields) { selected.push(fields); return this; }, populate() { return this; },
        sort() { return this; }, lean() { return this; },
        then(resolve, reject) { return Promise.resolve(value).then(resolve, reject); } };
}
function noCredentials(value) {
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
        assert.ok(!['password', 'refreshTokens'].includes(key), `Exposed ${key}`);
        noCredentials(child);
    }
}
const tick = () => new Promise(resolve => setImmediate(resolve));

test('user credentials are excluded from queries, JSON, objects and populated documents', async t => {
    const user = staff();
    for (const value of [user.toJSON(), user.toObject(), JSON.parse(JSON.stringify({ user }))]) {
        noCredentials(value);
    }
    assert.equal(user.password, 'synthetic-hash'); // Internal authentication still has access.
    t.mock.method(User.collection, 'findOne', async (_filter, options) => {
        assert.equal(options.projection.password, 0);
        assert.equal(options.projection.refreshTokens, 0);
        return { _id: user._id, name: user.name, email: user.email, role: user.role };
    });
    noCredentials(await User.findOne({}).lean());
    const ticket = new Ticket({ creator: user, assignees: [user] });
    const comment = new Comment({ user, comment: 'Test' });
    const body = JSON.parse(JSON.stringify({ ticket, comment }));
    noCredentials(body);
    assert.equal(body.ticket.creator.email, user.email);
    assert.equal(body.ticket.assignees[0].name, user.name);
    assert.equal(body.comment.user.role, user.role);
});

test('login, signup, Google login and refresh preserve cookies without exposing credentials', async t => {
    const user = staff();
    user.password = await bcrypt.hash('test-password', 4);
    const selections = [];
    t.mock.method(User, 'findOne', () => query(user, selections));
    t.mock.method(User, 'findById', () => query(user, selections));
    t.mock.method(User.prototype, 'save', async function () { return this; });
    t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({
        getPayload: () => ({ email: user.email, sub: 'synthetic-sub' })
    }));
    let res = response();
    await auth.login({ body: { email: user.email, password: 'test-password' } }, res);
    assert.equal(res.statusCode, 200);
    assert.ok(res.cookies.accessToken && res.cookies.refreshToken);
    assert.ok(selections.includes('+password +refreshTokens'));
    noCredentials(res.body);
    assert.equal(res.body.user.avatar, 'test-avatar');
    res = response();
    await auth.googleLogin({ body: { token: 'synthetic-google-token' } }, res);
    assert.ok(res.cookies.refreshToken);
    assert.ok(selections.includes('+refreshTokens'));
    noCredentials(res.body);
    const refresh = generateRefreshToken(user);
    user.refreshTokens.push(refresh);
    res = response();
    await auth.refreshToken({ cookies: { refreshToken: refresh } }, res);
    assert.equal(res.statusCode, 200);
    assert.ok(res.cookies.accessToken);
    t.mock.method(User, 'findOne', () => query(null));
    t.mock.method(User, 'create', async fields => new User(fields));
    res = response();
    await auth.signup({ body: { email: 'new@example.invalid', username: 'New', password: 'test-password' } }, res);
    assert.equal(res.statusCode, 201);
    assert.ok(res.cookies.refreshToken);
    noCredentials(res.body);
});

test('profile responses retain hasPassword and password changes retain current refresh behavior', async t => {
    const user = staff();
    user.password = await bcrypt.hash('test-password', 4);
    const selections = [];
    t.mock.method(User, 'findById', () => query(user, selections));
    t.mock.method(User, 'findByIdAndUpdate', () => query(user, selections));
    t.mock.method(User.prototype, 'save', async function () { return this; });
    const req = { user, body: { name: 'Updated', avatar: 'data:image/png;base64,YQ==' }, cookies: { refreshToken: 'synthetic-refresh' } };
    for (const handler of [profile.getProfile, profile.updateProfile, profile.updateAvatar, profile.removeAvatar]) {
        const res = response();
        await handler(req, res);
        assert.equal(res.statusCode, 200);
        assert.equal(res.body.user.hasPassword, true);
        noCredentials(res.body);
    }
    assert.equal(selections.length, 4);
    assert.ok(selections.every(fields => fields === '+password'));
    const wrong = response();
    await profile.changePassword({ ...req, body: { currentPassword: 'wrong', newPassword: 'replacement' } }, wrong);
    assert.equal(wrong.statusCode, 400);
    const res = response();
    await profile.changePassword({ ...req, body: { currentPassword: 'test-password', newPassword: 'replacement' } }, res);
    assert.equal(res.statusCode, 200);
    assert.ok(await bcrypt.compare('replacement', user.password));
    assert.deepEqual([...user.refreshTokens], ['synthetic-refresh']);
    assert.ok(selections.includes('+password +refreshTokens'));
    noCredentials(res.body);
});

test('assignee promotion and ticket details never return staff credentials', async t => {
    const user = staff();
    t.mock.method(User, 'findOne', () => query(user));
    t.mock.method(User, 'find', () => query([user]));
    t.mock.method(User.prototype, 'save', async function () { return this; });
    t.mock.method(Scope, 'find', () => query([]));
    let res = response();
    await createAssignee({ body: { name: user.name, email: user.email, scopes: [] } }, res);
    assert.equal(res.statusCode, 200);
    noCredentials(res.body);
    const ticket = new Ticket({ creator: user, assignees: [user], title: 'Test' });
    t.mock.method(Ticket, 'findById', () => query(ticket));
    t.mock.method(Comment, 'find', () => query([]));
    res = response();
    await tickets.getTicketDetails({ user, params: { ticketId: ticket.id } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.assignees[0].email, user.email);
    noCredentials(res.body);
});

test('draft creation and editing use identical issue embeddings and safe suggestions', async t => {
    t.mock.method(console, 'time', () => {});
    const user = staff();
    const draft = new Ticket({ issue: '  Original issue  ', title: 'Test', summary: 'Test', category: 'Test' });
    t.mock.method(User, 'findOne', () => query(user));
    t.mock.method(User, 'find', () => query([user]));
    t.mock.method(Scope, 'find', () => query([]));
    t.mock.method(Ticket, 'create', async fields => { Object.assign(draft, fields); return draft; });
    t.mock.method(Ticket.prototype, 'save', async function () { return this; });
    // Similarity finds no target: no real Atlas request or writes.
    let editing = false;
    t.mock.method(Ticket, 'findById', () => {
        const result = query(editing ? draft : null);
        result.select = () => query(null); // Isolate background similarity lookup.
        return result;
    });
    let updates = 0;
    t.mock.method(Ticket, 'findByIdAndUpdate', async () => { updates++; return draft; });
    t.mock.method(nodemailer, 'createTransport', () => ({ sendMail: async () => ({}) }));
    let res = response();
    await tickets.createDraftTicket({ body: { email: user.email, issue: draft.issue } }, res);
    assert.equal(res.statusCode, 200);
    noCredentials(res.body);
    const waitFor = async count => {
        for (let n = 0; n < 100 && updates < count; n++) await new Promise(resolve => setTimeout(resolve, 10));
        assert.equal(updates, count);
        await tick();
    };
    await waitFor(1);
    editing = true;
    res = response();
    await tickets.updateDraftTicket({ params: { id: draft.id }, body: { title: 'Edited', summary: 'Changed', category: 'Test', resolution_path: ['Test'] } }, res);
    assert.equal(res.statusCode, 200);
    await waitFor(2);
    const inputs = aiRequests.filter(r => r.path === '/api/embed').slice(-2).map(r => r.body.input);
    assert.deepEqual(inputs, ['Original issue', 'Original issue']);
    assert.equal(ticketToEmbeddingText({ issue: '  Original issue  ', title: 'Changed' }), 'Original issue');
    assert.equal(ticketToEmbeddingText({}), '');
});

test('generation, merging and embeddings use configured host and distinct model settings', async t => {
    t.mock.method(console, 'time', () => {});
    aiRequests.length = 0;
    await createDraftTicketAI('Test', 'Test', 'Staff');
    await mergeDraftTicketsAI('Test', 'Test', 'Staff');
    await computeEmbedding('Test');
    assert.deepEqual(aiRequests.map(r => r.body.model), ['test-generation', 'test-generation', 'test-embedding']);
});

test('guest tracking returns exactly once for success, mismatch, missing ticket and query failure', async t => {
    for (const scenario of ['success', 'mismatch', 'missing', 'error']) {
        t.mock.method(Ticket, 'findById', async () => {
            if (scenario === 'error') throw new Error('Synthetic query failure');
            return scenario === 'missing' ? null : { id: 'test-id', email: 'guest@example.invalid', status: 'New', title: 'Test', issue: 'Test' };
        });
        const res = response();
        await tickets.trackTicket({ params: { id: 'test-id' }, body: { email: scenario === 'mismatch' ? 'other@example.invalid' : 'guest@example.invalid' } }, res);
        assert.equal(res.statusCode, { success: 200, mismatch: 403, missing: 404, error: 500 }[scenario]);
    }
});

test('reassignment replaces the current assignee, preserves others and avoids duplicates', async t => {
    const current = staff();
    const next = staff();
    const other = new mongoose.Types.ObjectId();
    t.mock.method(User, 'findById', async id => String(id) === current.id ? current : next);
    t.mock.method(HistoryLog, 'create', async fields => fields);
    t.mock.method(Ticket.prototype, 'save', async function () { return this; });
    for (const ids of [[current._id, other], [current._id, next._id, other], [current._id]]) {
        const ticket = new Ticket({ assignees: ids, status: 'Solving' });
        t.mock.method(Ticket, 'findById', async () => ticket);
        const res = response();
        await tickets.updateTicket({ user: current, body: { ticketId: ticket.id, reassignedAssigneeId: next.id } }, res);
        assert.equal(res.statusCode, 200);
        assert.ok(!ticket.assignees.some(id => id.equals(current._id)));
        assert.equal(ticket.assignees.filter(id => id.equals(next._id)).length, 1);
        if (ids.length > 1) assert.ok(ticket.assignees.some(id => id.equals(other)));
    }
});

test('removed HTTP endpoints are 404; existing auth and health routes remain', async () => {
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
        for (const path of ['/test', '/test/embed', '/test/merge', '/ai/drafts', '/ai/merge']) {
            assert.equal((await fetch(base + '/api/v1' + path, { method: 'POST' })).status, 404);
        }
        assert.equal((await fetch(base + '/api/v1/health')).status, 200);
        assert.equal((await fetch(base + '/api/v1/profile')).status, 401);
        assert.equal((await fetch(base + '/api/v1/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 400);
    } finally { await new Promise(resolve => server.close(resolve)); }
});

function child(source, extraEnv = {}) {
    return spawnSync(process.execPath, ['--input-type=module', '-e', source], {
        cwd: new URL('../', import.meta.url), encoding: 'utf8', timeout: 15000,
        env: { ...process.env, ...extraEnv }
    });
}

test('production and unspecified environments ignore rate-limit bypass; local bypass remains', () => {
    for (const mode of ['production', '', 'development', 'test']) {
        const result = child(`
            import express from 'express';
            import {globalRateLimit, loginRateLimit} from './middlewares/rateLimiter.js';
            const app=express(); app.use(globalRateLimit); app.post('/login', loginRateLimit, (_req,res)=>res.sendStatus(200));
            const server=app.listen(0,'127.0.0.1'); await new Promise(r=>server.once('listening',r));
            let status; for(let n=0;n<51;n++) status=(await fetch('http://127.0.0.1:'+server.address().port+'/login',{method:'POST'})).status;
            console.log(status); await new Promise(r=>server.close(r));
        `, { NODE_ENV: mode, DISABLE_RATE_LIMIT: 'true' });
        assert.equal(result.status, 0, result.stderr);
        assert.equal(result.stdout.trim(), ['development', 'test'].includes(mode) ? '200' : '429');
    }
});

test('startup database and listener failures exit unsuccessfully without real connections', () => {
    for (const failure of ['database', 'listener']) {
        const result = child(`
            import mongoose from 'mongoose';
            import {EventEmitter} from 'node:events';
            mongoose.connect=async()=>{${failure === 'database' ? "throw new Error('Synthetic database failure')" : 'return {connection:{}}'}};
            mongoose.disconnect=async()=>{};
            const {default:app}=await import('./app.js');
            app.listen=()=>{const s=new EventEmitter();process.nextTick(()=>s.emit('error',new Error('Synthetic listener failure')));return s};
            await import('./server.js');
        `);
        assert.equal(result.status, 1, result.stderr);
        assert.match(result.stderr, /Backend startup failed/);
    }
});

test('Ollama configuration retains existing defaults', () => {
    const result = child(`const c=await import('./config/ollama.js');console.log(JSON.stringify(c))`, {
        OLLAMA_HOST: '', OLLAMA_MODEL: '', OLLAMA_EMBEDDING_MODEL: ''
    });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), {
        OLLAMA_HOST: 'http://localhost:11434', OLLAMA_MODEL: 'llama3.2', OLLAMA_EMBEDDING_MODEL: 'nomic-embed-text'
    });
});
