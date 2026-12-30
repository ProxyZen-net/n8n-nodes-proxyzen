import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	ILoadOptionsFunctions,
} from 'n8n-workflow';

const BASE_URL = 'https://proxyzen.net/api/v1';

export async function apiRequest(
	this: IExecuteFunctions | ILoadOptionsFunctions,
	method: IHttpRequestMethods,
	path: string,
	options: { qs?: IDataObject; body?: IDataObject } = {},
): Promise<IDataObject> {
	return (await this.helpers.httpRequestWithAuthentication.call(this, 'proxyZenApi', {
		method,
		url: BASE_URL + path,
		headers: { Accept: 'application/json' },
		json: true,
		timeout: 60000,
		...options,
	})) as IDataObject;
}

/** Proxy URL for a residential or mobile plan: country and session go into the login. */
export function trafficProxyUrl(
	plan: IDataObject,
	options: { protocol: string; country?: string; session?: string; minutes?: number },
): string {
	let user = String(plan.username);
	if (options.country) user += `-country-${options.country.toUpperCase()}`;
	if (options.session) user += `-session-${options.session}-time-${options.minutes ?? 10}`;
	const port = options.protocol === 'socks5' ? plan.socks5_port : plan.http_port;
	const auth = `${encodeURIComponent(user)}:${encodeURIComponent(String(plan.password))}`;
	return `${options.protocol}://${auth}@${String(plan.host)}:${String(port)}`;
}
