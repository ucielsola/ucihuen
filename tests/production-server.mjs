import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import handler from '../.vercel/output/functions/_render.func/dist/server/entry.mjs';

const output = new URL('../.vercel/output/', import.meta.url);
const staticRoot = fileURLToPath(new URL('static/', output));
const { routes } = JSON.parse(await readFile(new URL('config.json', output), 'utf8'));
const negotiation = routes.slice(
	0,
	routes.findIndex(({ handle }) => handle === 'filesystem')
);
const types = {
	'.css': 'text/css',
	'.html': 'text/html',
	'.js': 'application/javascript',
	'.json': 'application/json',
	'.md': 'text/markdown',
	'.txt': 'text/plain',
	'.xml': 'application/xml'
};

export async function startProductionServer(port = 0) {
	const server = createServer(async (req, res) => {
		try {
			const { pathname } = new URL(req.url, 'http://127.0.0.1');
			for (const route of negotiation) {
				const match = new RegExp(route.src).exec(pathname);
				if (!match) continue;
				if (route.headers)
					for (const [key, value] of Object.entries(route.headers)) res.setHeader(key, value);
				if (
					route.dest &&
					route.has.every(({ key, value }) => new RegExp(value).test(req.headers[key] ?? ''))
				) {
					req.url = route.dest.replace('$1', match[1]);
					return await handler(req, res);
				}
			}
			if (pathname !== '/') {
				const name = extname(pathname) ? pathname : join(pathname, 'index.html');
				try {
					const body = await readFile(join(staticRoot, name));
					const mime = types[extname(name)];
					if (mime) res.setHeader('Content-Type', mime + '; charset=utf-8');
					return res.end(req.method === 'HEAD' ? undefined : body);
				} catch (error) {
					if (error.code !== 'ENOENT' && error.code !== 'EISDIR') throw error;
				}
			}
			await handler(req, res);
		} catch (error) {
			console.error(error);
			res.statusCode = 500;
			res.end();
		}
	});
	await new Promise((resolve, reject) => {
		server.once('error', reject);
		server.listen(port, '127.0.0.1', resolve);
	});
	return { origin: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const { origin } = await startProductionServer(Number(process.env.PORT || 4321));
	console.log(origin);
}
