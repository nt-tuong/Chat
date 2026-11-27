#!/usr/bin/env node

// Set BUILD_TARGET from command line argument
const target = process.argv[2];

if (!target) {
    console.error('Usage: node scripts/build.js <target>');
    console.error('Targets: sidePanel, content, main-script, service-worker, snippet, dashboard');
    process.exit(1);
}

// Set environment variable
process.env.BUILD_TARGET = target;

// Use webpack programmatically to track build times
const webpack = require('webpack');
const webpackConfig = require('../webpack.config.js');

// Get configs based on BUILD_TARGET
const configs = webpackConfig();

// Helper function to format time
function formatTime(ms) {
    if (ms < 1000) {
        return `${ms.toFixed(0)}ms`;
    } else if (ms < 60000) {
        return `${(ms / 1000).toFixed(2)}s`;
    } else {
        const minutes = Math.floor(ms / 60000);
        const seconds = ((ms % 60000) / 1000).toFixed(2);
        return `${minutes}m ${seconds}s`;
    }
}

// Helper function to get pack name from config
function getPackName(config) {
    return config.output?.filename || 'unknown';
}

// Track build times for each pack
const buildTimes = [];

// Build each config
async function buildAll() {
    const totalStartTime = Date.now();
    
    console.log('\n🚀 Starting build process...\n');
    
    for (let i = 0; i < configs.length; i++) {
        const config = configs[i];
        const packName = getPackName(config);
        const startTime = Date.now();
        
        console.log(`📦 Building: ${packName}...`);
        
        await new Promise((resolve, reject) => {
            webpack(config, (err, stats) => {
                const endTime = Date.now();
                const buildTime = endTime - startTime;
                
                if (err) {
                    console.error(`❌ Error building ${packName}:`, err);
                    reject(err);
                    return;
                }
                
                if (stats.hasErrors()) {
                    console.error(`❌ Build errors in ${packName}:`);
                    console.error(stats.toString({ colors: true, errors: true }));
                    reject(new Error(`Build failed for ${packName}`));
                    return;
                }
                
                buildTimes.push({ pack: packName, time: buildTime });
                console.log(`✅ ${packName} built in ${formatTime(buildTime)}\n`);
                resolve();
            });
        });
    }
    
    const totalTime = Date.now() - totalStartTime;
    
    // Sort build times from fastest to slowest
    const sortedBuildTimes = [...buildTimes].sort((a, b) => a.time - b.time);
    
    // Helper function to get rank emoji
    function getRankEmoji(rank) {
        const medals = ['🥇', '🥈', '🥉'];
        return medals[rank - 1] || `${rank}.`;
    }
    
    // Display summary with ranking
    console.log('\n' + '='.repeat(60));
    console.log('📊 Build Summary & Ranking:');
    console.log('='.repeat(60));
    console.log('  Rank  Pack Name'.padEnd(30) + 'Build Time');
    console.log('-' + '-'.repeat(59));
    
    sortedBuildTimes.forEach(({ pack, time }, index) => {
        const rank = index + 1;
        const rankDisplay = getRankEmoji(rank);
        console.log(`  ${rankDisplay.padEnd(6)} ${pack.padEnd(22)} ${formatTime(time).padStart(10)}`);
    });
    
    console.log('='.repeat(60));
    console.log(`  Total build time: ${formatTime(totalTime).padStart(45)}`);
    console.log(`  Average build time: ${formatTime(totalTime / buildTimes.length).padStart(42)}`);
    console.log(`  Fastest: ${sortedBuildTimes[0].pack} (${formatTime(sortedBuildTimes[0].time)})`);
    console.log(`  Slowest: ${sortedBuildTimes[sortedBuildTimes.length - 1].pack} (${formatTime(sortedBuildTimes[sortedBuildTimes.length - 1].time)})`);
    console.log('='.repeat(60) + '\n');
}

// Run build
buildAll().catch((err) => {
    console.error('Build failed:', err);
    process.exit(1);
});

