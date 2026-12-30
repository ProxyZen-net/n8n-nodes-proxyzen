import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	Icon,
	INodeProperties,
} from 'n8n-workflow';

export class ProxyZenApi implements ICredentialType {
	name = 'proxyZenApi';

	displayName = 'ProxyZen API';

	icon: Icon = { light: 'file:../icons/proxyzen.svg', dark: 'file:../icons/proxyzen.dark.svg' };

	documentationUrl = 'https://github.com/ProxyZen-net/n8n-nodes-proxyzen?tab=readme-ov-file#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			placeholder: 'pz_...',
			description: 'Create a key at https://proxyzen.net/cabinet/api',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: { headers: { Authorization: '=Bearer {{$credentials.apiKey}}' } },
	};

	test: ICredentialTestRequest = {
		request: { baseURL: 'https://proxyzen.net/api/v1', url: '/balance' },
	};
}
