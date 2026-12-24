import { createServer } from 'node:http';

/** Answers like Resend's POST /emails and lists what it received on GET /emails. */
const emails = [];

createServer(async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'POST') {
    let body = '';
    for await (const chunk of req) body += chunk;
    emails.push(JSON.parse(body));
    res.end(JSON.stringify({ id: String(emails.length) }));
  } else {
    res.end(JSON.stringify(emails));
  }
}).listen(Number(process.env.PORT));
