// server.js - Express backend with PostgreSQL for Aarambh Survey
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static('public'));

// PostgreSQL connection
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Initialize database table
async function initializeDatabase() {
    try {
        const createTableQuery = `
            CREATE TABLE IF NOT EXISTS survey_responses (
                id SERIAL PRIMARY KEY,
                response_id VARCHAR(255) UNIQUE NOT NULL,
                submitted_at TIMESTAMP NOT NULL,
                server_received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                
                -- Demographics
                age VARCHAR(50),
                income VARCHAR(100),
                
                -- Assets (stored as JSON array)
                assets JSONB,
                calculated_asset_count INTEGER,
                
                -- Tracking habits
                tracking_method JSONB,
                difficult_assets JSONB,
                
                -- MVP Priorities
                mvp_assets JSONB,
                rating_networth INTEGER,
                rating_allocation INTEGER,
                rating_xirr INTEGER,
                rating_historical INTEGER,
                rating_goals INTEGER,
                rating_import INTEGER,
                rating_mobile INTEGER,
                pain_points JSONB,
                
                -- Input methods
                input_rank_1 INTEGER,
                input_rank_2 INTEGER,
                input_rank_3 INTEGER,
                input_rank_4 INTEGER,
                
                -- Pricing
                willing_to_pay VARCHAR(100),
                pricing VARCHAR(100),
                
                -- Privacy
                data_storage VARCHAR(100),
                
                -- Feedback
                feedback TEXT,
                email VARCHAR(255),
                
                -- Full JSON backup
                full_response JSONB
            );
            
            CREATE INDEX IF NOT EXISTS idx_response_id ON survey_responses(response_id);
            CREATE INDEX IF NOT EXISTS idx_submitted_at ON survey_responses(submitted_at);
        `;
        
        await pool.query(createTableQuery);
        console.log('✅ Database table initialized');
        
    } catch (error) {
        console.error('❌ Database initialization error:', error);
        throw error;
    }
}

// Health check
app.get('/health', async (req, res) => {
    try {
        // Test database connection
        await pool.query('SELECT NOW()');
        res.json({ 
            status: 'ok', 
            message: 'Aarambh Survey API is running',
            database: 'connected',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: 'Database connection failed',
            timestamp: new Date().toISOString()
        });
    }
});

// Submit survey
app.post('/api/survey/submit', async (req, res) => {
    try {
        const surveyData = req.body;
        console.log('📥 Received survey submission');
        
        // Validate required fields
        if (!surveyData.age || !surveyData.income) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields (age, income)'
            });
        }
        
        // Generate response ID if not present
        const responseId = surveyData.responseId || 'RESP_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        const submittedAt = surveyData.submittedAt || new Date().toISOString();
        
        // Insert into database
        const insertQuery = `
            INSERT INTO survey_responses (
                response_id, submitted_at, age, income,
                assets, calculated_asset_count,
                tracking_method, difficult_assets,
                mvp_assets,
                rating_networth, rating_allocation, rating_xirr,
                rating_historical, rating_goals, rating_import, rating_mobile,
                pain_points,
                input_rank_1, input_rank_2, input_rank_3, input_rank_4,
                willing_to_pay, pricing,
                data_storage, feedback, email,
                full_response
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17,
                $18, $19, $20, $21, $22, $23, $24, $25, $26, $27
            )
            ON CONFLICT (response_id) DO NOTHING
            RETURNING id;
        `;
        
        const values = [
            responseId,
            submittedAt,
            surveyData.age,
            surveyData.income,
            JSON.stringify(surveyData.assets || []),
            surveyData.calculatedAssetCount || 0,
            JSON.stringify(surveyData.trackingMethod || []),
            JSON.stringify(surveyData.difficultAssets || []),
            JSON.stringify(surveyData.mvpAssets || []),
            parseInt(surveyData.rating_networth) || null,
            parseInt(surveyData.rating_allocation) || null,
            parseInt(surveyData.rating_xirr) || null,
            parseInt(surveyData.rating_historical) || null,
            parseInt(surveyData.rating_goals) || null,
            parseInt(surveyData.rating_import) || null,
            parseInt(surveyData.rating_mobile) || null,
            JSON.stringify(surveyData.painPoints || []),
            parseInt(surveyData.input_rank_1) || null,
            parseInt(surveyData.input_rank_2) || null,
            parseInt(surveyData.input_rank_3) || null,
            parseInt(surveyData.input_rank_4) || null,
            surveyData.willingToPay || null,
            surveyData.pricing || null,
            surveyData.dataStorage || null,
            surveyData.feedback || null,
            surveyData.email || null,
            JSON.stringify(surveyData)
        ];
        
        const result = await pool.query(insertQuery, values);
        
        console.log(`✅ Saved to database: ${responseId}`);
        
        res.json({
            success: true,
            message: 'Survey saved to database!',
            responseId: responseId
        });
        
    } catch (error) {
        console.error('❌ Database error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to save to database'
        });
    }
});

// Get response count
app.get('/api/survey/count', async (req, res) => {
    try {
        const result = await pool.query('SELECT COUNT(*) FROM survey_responses');
        const count = parseInt(result.rows[0].count);
        
        console.log(`📊 Total responses: ${count}`);
        
        res.json({
            success: true,
            count: count
        });
    } catch (error) {
        console.error('❌ Count error:', error);
        res.json({ success: true, count: 0 });
    }
});

// Export all responses as JSON
app.get('/api/survey/export/json', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT full_response FROM survey_responses ORDER BY submitted_at DESC'
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'No responses found'
            });
        }
        
        const responses = result.rows.map(row => row.full_response);
        
        console.log(`📤 Exporting ${responses.length} responses as JSON`);
        
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="aarambh-survey-${Date.now()}.json"`);
        res.json(responses);
        
    } catch (error) {
        console.error('❌ Export error:', error);
        res.status(500).json({
            success: false,
            error: 'Export failed'
        });
    }
});

// Export all responses as CSV
app.get('/api/survey/export/csv', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM survey_responses ORDER BY submitted_at DESC'
        );
        
        if (result.rows.length === 0) {
            return res.status(404).send('No responses found');
        }
        
        const csv = convertToCSV(result.rows);
        
        console.log(`📤 Exporting ${result.rows.length} responses as CSV`);
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="aarambh-survey-${Date.now()}.csv"`);
        res.send(csv);
        
    } catch (error) {
        console.error('❌ Export error:', error);
        res.status(500).send('Export failed');
    }
});

// Helper function to convert to CSV
function convertToCSV(rows) {
    if (rows.length === 0) return '';
    
    // Get all column names
    const columns = Object.keys(rows[0]);
    
    // CSV header
    let csv = columns.map(col => `"${col}"`).join(',') + '\n';
    
    // CSV rows
    rows.forEach(row => {
        const values = columns.map(col => {
            let value = row[col];
            
            // Handle JSON fields
            if (typeof value === 'object' && value !== null) {
                value = JSON.stringify(value);
            }
            
            // Handle null
            if (value === null || value === undefined) {
                value = '';
            }
            
            // Escape quotes
            if (typeof value === 'string') {
                value = value.replace(/"/g, '""');
            }
            
            return `"${value}"`;
        });
        
        csv += values.join(',') + '\n';
    });
    
    return csv;
}

// Start server
async function startServer() {
    try {
        // Initialize database
        await initializeDatabase();
        
        // Start listening
        app.listen(PORT, () => {
            console.log('\n' + '='.repeat(60));
            console.log('🚀 AARAMBH SURVEY API (PostgreSQL)');
            console.log('='.repeat(60));
            console.log(`\n📡 Server: http://localhost:${PORT}`);
            console.log(`💾 Database: PostgreSQL connected`);
            console.log(`\n✨ Ready to collect responses!\n`);
        });
        
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('\n👋 Shutting down gracefully...');
    await pool.end();
    process.exit(0);
});

process.on('SIGINT', async () => {
    console.log('\n👋 Shutting down gracefully...');
    await pool.end();
    process.exit(0);
});

startServer();
