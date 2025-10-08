const DEFAULT_MODEL = 'gemini-2.5-flash-preview-05-20';

const ENV_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
const ENV_MODEL = process.env.EXPO_PUBLIC_GEMINI_MODEL;

export const GEMINI_MODEL = ENV_MODEL || DEFAULT_MODEL;

export async function callGemini(
	payload,
	{
		apiKey,
		model = GEMINI_MODEL,
		retries = 3,
		backoffMs = 1000,
	} = {},
) {
	if (!payload) {
		throw new Error('Payload inválido para a API Gemini.');
	}

	const resolvedApiKey = apiKey || ENV_API_KEY;

	if (!resolvedApiKey) {
		throw new Error(
			'Nenhuma chave da API Gemini foi configurada. Defina EXPO_PUBLIC_GEMINI_API_KEY no arquivo .env.',
		);
	}

	const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${resolvedApiKey}`;

	for (let attempt = 0; attempt < retries; attempt += 1) {
		try {
			const response = await fetch(apiUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload),
			});

			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`);
			}

			const result = await response.json();
			const text = result.candidates?.[0]?.content?.parts?.[0]?.text;

			if (!text) {
				throw new Error('Resposta inválida da API Gemini.');
			}

			return text.trim();
		} catch (error) {
			if (attempt === retries - 1) {
				throw error;
			}

			await new Promise((resolve) =>
				setTimeout(resolve, backoffMs * 2 ** attempt),
			);
		}
	}

	throw new Error('Falha ao se comunicar com a API Gemini.');
}

export function sanitizeGeminiJson(text) {
	if (!text) {
		return text;
	}

	return text.replace(/^```json\s*|```\s*$/g, '');
}
