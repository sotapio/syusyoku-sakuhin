import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profile.js';
import cardRoutes from './routes/cards.js';
import exchangeRoutes from './routes/exchange.js';
const app = express();
const PORT = process.env.PORT || 3000;
app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/cards', cardRoutes);
app.use('/api/exchange', exchangeRoutes);
app.get('/', (req, res) => {
    res.send('cajuca backend is running');
});
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
