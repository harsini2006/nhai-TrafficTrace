import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleRequest } from './lib/requestHandler.mjs';

const PORT = Number(process.env.PORT) || 4173;
const server = http.createServer(handleRequest);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`TrafficTrace server listening at http://localhost:${PORT}`);
  });
}

export default handleRequest;
export { server };
