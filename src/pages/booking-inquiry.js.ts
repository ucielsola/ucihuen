import type { APIRoute } from 'astro';
import inquiryModule from '../lib/inquiry.mjs?raw';

export const GET: APIRoute = () =>
	new Response(inquiryModule, {
		headers: { 'Content-Type': 'application/javascript; charset=utf-8' }
	});
