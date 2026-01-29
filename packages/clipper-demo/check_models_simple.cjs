const https = require('https');

const url = 'https://generativelanguage.googleapis.com/v1beta/models?key=AIzaSyBv6zbWj0c7IbjeUbupDEagMvPsBKC7XUA';

https.get(url, (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    try {
      const json = JSON.parse(data);
      if (json.models) {
        console.log("--- START MODEL LIST ---");
        json.models.forEach(m => {
            // Log all models to be safe, filtering visually
            if (m.name.includes('gemini')) {
                console.log(m.name);
            }
        });
        console.log("--- END MODEL LIST ---");
      } else {
        console.log("API Response:", JSON.stringify(json, null, 2));
      }
    } catch (e) {
      console.error("Parse Error:", e.message);
    }
  });
}).on('error', (err) => {
  console.error("Net Error: " + err.message);
});
