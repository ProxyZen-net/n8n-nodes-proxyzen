import type {
	IDataObject,
	IExecuteFunctions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';
import { properties } from './descriptions';
import { apiRequest, trafficProxyUrl } from './transport';

const list = (response: IDataObject) => (response.data ?? []) as IDataObject[];

async function run(this: IExecuteFunctions, i: number): Promise<IDataObject | IDataObject[]> {
	const resource = this.getNodeParameter('resource', i) as string;
	const operation = this.getNodeParameter('operation', i) as string;
	const param = <T>(name: string) => this.getNodeParameter(name, i) as T;

	switch (`${resource}.${operation}`) {
		case 'account.getBalance':
			return await apiRequest.call(this, 'GET', '/balance');

		case 'country.getAll':
			return list(await apiRequest.call(this, 'GET', '/countries'));

		case 'country.getPrices':
			return list(
				await apiRequest.call(this, 'GET', '/prices', {
					qs: { country: param<string>('country'), type: param<string>('ipType') },
				}),
			);

		case 'proxy.buy':
			return await apiRequest.call(this, 'POST', '/orders', {
				body: {
					country: param<string>('country'),
					type: param<string>('ipType'),
					quantity: param<number>('quantity'),
					days: param<number>('days'),
					auto_renew: param<boolean>('autoRenew'),
				},
			});

		case 'proxy.getAll': {
			const limit = param<boolean>('returnAll') ? Infinity : param<number>('limit');
			const filters = param<IDataObject>('filters');
			const proxies: IDataObject[] = [];
			for (let page = 1; proxies.length < limit; page++) {
				const response = await apiRequest.call(this, 'GET', '/proxies', {
					qs: { ...filters, per_page: 100, page },
				});
				proxies.push(...list(response));
				if (page >= Number((response.meta as IDataObject).last_page)) break;
			}
			return proxies.slice(0, limit);
		}

		case 'proxy.renew':
			return await apiRequest.call(this, 'POST', '/proxies/renew', {
				body: { ids: [param<number>('proxyId')], days: param<number>('days') },
			});

		case 'proxy.setAutoRenew':
			return await apiRequest.call(this, 'POST', `/proxies/${param<number>('proxyId')}/auto-renew`, {
				body: { enabled: param<boolean>('autoRenew') },
			});

		case 'traffic.buy':
			return await apiRequest.call(this, 'POST', '/traffic/orders', {
				body: { type: param<string>('trafficType'), gb: param<number>('gb') },
			});

		case 'traffic.getPlans':
			return list(await apiRequest.call(this, 'GET', '/traffic/plans'));

		case 'traffic.getProxyUrl': {
			const type = param<string>('trafficType');
			const plans = list(await apiRequest.call(this, 'GET', '/traffic/plans')).filter(
				(p) => p.type === type,
			);
			const plan = plans.find((p) => p.current) ?? plans[0];
			if (!plan) {
				throw new NodeOperationError(this.getNode(), `You have no ${type} traffic yet`, {
					itemIndex: i,
					description: 'Buy at least 1 GB with the Buy operation or at https://proxyzen.net',
				});
			}
			let session: string | undefined;
			if (param<boolean>('sticky')) {
				session = param<string>('session') || Math.random().toString(36).slice(2, 8).padEnd(6, '0');
				if (!/^[A-Za-z0-9]+$/.test(session)) {
					throw new NodeOperationError(this.getNode(), 'Session: use letters and digits only', { itemIndex: i });
				}
			}
			const country = param<string>('trafficCountry');
			const url = trafficProxyUrl(plan, {
				protocol: param<string>('protocol'),
				country,
				session,
				minutes: session ? param<number>('minutes') : undefined,
			});
			return { proxyUrl: url, type, country: country || null, session: session ?? null, remaining_gb: plan.remaining_gb };
		}

		default:
			throw new NodeOperationError(this.getNode(), `Unknown operation: ${resource}.${operation}`, { itemIndex: i });
	}
}

export class ProxyZen implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'ProxyZen',
		name: 'proxyZen',
		icon: { light: 'file:../../icons/proxyzen.svg', dark: 'file:../../icons/proxyzen.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Buy and manage IPv4, IPv6, residential and mobile proxies',
		defaults: { name: 'ProxyZen' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'proxyZenApi', required: true }],
		properties,
	};

	methods = {
		loadOptions: {
			async getCountries(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const type = this.getCurrentNodeParameter('ipType') as string;
				return list(await apiRequest.call(this, 'GET', '/countries'))
					.filter((c) => Number((c.available as IDataObject)[type]) > 0)
					.map((c) => ({ name: String(c.name), value: String(c.code) }));
			},
			async getTrafficCountries(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				// The parameter is empty for a moment when the user switches to another resource
				const type = (this.getCurrentNodeParameter('trafficType') as string) || 'residential';
				const countries = list(await apiRequest.call(this, 'GET', '/traffic/countries', { qs: { type } }));
				return [
					{ name: 'Any Country', value: '' },
					...countries.map((c) => ({ name: String(c.name), value: String(c.code) })),
				];
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const output: INodeExecutionData[] = [];
		for (let i = 0; i < items.length; i++) {
			try {
				const result = await run.call(this, i);
				output.push(
					...this.helpers.constructExecutionMetaData(this.helpers.returnJsonArray(result), {
						itemData: { item: i },
					}),
				);
			} catch (error) {
				if (this.continueOnFail()) {
					output.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				if (error instanceof NodeOperationError) {
					throw new NodeOperationError(this.getNode(), error, { itemIndex: i });
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
			}
		}
		return [output];
	}
}
