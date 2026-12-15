import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import app from './app.js';

const PORT = process.env.PORT || 50001;

try {
    await connectDB();
    await new Promise((resolve, reject) => {
        const server = app.listen(PORT, resolve);
        server.once('error', reject);
    });
    console.log(`Server up and running on port ${PORT}`);
} catch (error) {
    console.error('Backend startup failed:', error);
    process.exitCode = 1;
    await mongoose.disconnect();
}
