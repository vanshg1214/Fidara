// Vercel entry point. Vercel's Express support looks for the app in a top-level file (index.js, app.js or server.js);
// the real server lives in server/server.js. Locally, run it with `npm run dev` inside server/.
module.exports = require('./server/server.js');
