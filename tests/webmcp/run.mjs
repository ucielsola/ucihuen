import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [mode, ...extra] = process.argv.slice(2);
if (!['smoke', 'browser', 'simulate'].includes(mode))
	throw new Error('Choose smoke, browser or simulate');

const productionServer = process.env.WEBMCP_SITE_URL
	? undefined
	: await (await import('../production-server.mjs')).startProductionServer();
const origin = process.env.WEBMCP_SITE_URL ?? productionServer.origin;
const cli = fileURLToPath(import.meta.resolve('webmcp-evals/package.json')).replace(
	/package\.json$/,
	'dist/bin/webmcp-evals.js'
);
const suite =
	mode === 'simulate' ? ['-s', 'tests/webmcp/simulations.json'] : ['-e', 'tests/webmcp/evals.json'];
const ai =
	mode === 'smoke'
		? []
		: [
				'--runs',
				process.env.WEBMCP_RUNS || '5',
				'--reporter',
				'console',
				'json',
				'html',
				'--output-dir',
				`.evals/${mode}`,
				...(process.env.WEBMCP_MODEL ? ['--model', process.env.WEBMCP_MODEL] : []),
				...(mode === 'simulate' && process.env.WEBMCP_JUDGE_MODEL
					? ['--judge-model', process.env.WEBMCP_JUDGE_MODEL]
					: [])
			];
const locales = process.env.WEBMCP_LOCALE ? [process.env.WEBMCP_LOCALE] : ['es', 'en', 'pt'];
try {
	for (const locale of locales) {
		if (!['es', 'en', 'pt'].includes(locale)) throw new Error('WEBMCP_LOCALE must be es, en or pt');
		const url = new URL(locale === 'es' ? '/' : '/' + locale, origin);
		console.log(`WebMCP ${mode}: ${url}`);
		const subset =
			mode === 'smoke'
				? ['--filter', '/^(?!EN Invalid dates$)/']
				: ['--filter', `/^${locale.toUpperCase()} /`];
		const code = await new Promise((resolve, reject) => {
			const child = spawn(
				process.execPath,
				[cli, mode, '-u', url.href, ...suite, ...ai, ...subset, ...extra],
				{ stdio: 'inherit' }
			);
			child.on('error', reject);
			child.on('exit', (code) => resolve(code ?? 1));
		});
		if (code) process.exitCode = code;
	}
} finally {
	productionServer?.close();
}
