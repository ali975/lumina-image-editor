export const NETWORK_LINK_POLICY = {
  outboundClient: 'none',
  externalLinks: {
    allowedSchemes: ['https'],
    downgradeProtection: 'https-only',
    openTarget: 'system-browser-only',
    blockEmbeddedCredentials: true,
    blockLoopbackHosts: true,
    blockPrivateIpLiterals: true,
    proxyMode: 'unsupported',
    userUrlProxying: 'forbidden',
  },
  tls: {
    pinning: 'not-applicable-without-embedded-http-client',
    certificateValidation: 'delegated-to-system-browser-or-os-stack',
    customCaHandling: 'delegated-to-system-browser',
  },
  corporateEnvironment: {
    proxyConfiguration: 'delegated-to-system-browser',
    customCaConfiguration: 'delegated-to-system-browser',
    note: 'Lumina does not proxy, tunnel, fetch or inspect external URLs on behalf of the user.',
  },
} as const;

export type NetworkLinkValidationFailure =
  | 'invalid-url'
  | 'insecure-scheme'
  | 'embedded-credentials'
  | 'loopback-host'
  | 'private-ip';

export type NetworkLinkValidationResult = {
  allowed: boolean;
  normalizedUrl: string | null;
  sanitizedUrl: string | null;
  failure: NetworkLinkValidationFailure | null;
  userMessage: string;
};

const IPV4_PATTERN = /^(?<a>\d{1,3})\.(?<b>\d{1,3})\.(?<c>\d{1,3})\.(?<d>\d{1,3})$/;

const normalizeHost = (hostname: string) => hostname.trim().replace(/^\[|\]$/g, '').toLowerCase();

const parseIpv4 = (hostname: string) => {
  const match = IPV4_PATTERN.exec(hostname);
  if (!match?.groups) {
    return null;
  }

  const octets = [match.groups.a, match.groups.b, match.groups.c, match.groups.d].map((value) => Number(value));
  if (octets.some((octet) => Number.isNaN(octet) || octet < 0 || octet > 255)) {
    return null;
  }

  return octets as [number, number, number, number];
};

const isLoopbackOrPrivateIpv4 = (hostname: string) => {
  const octets = parseIpv4(hostname);
  if (!octets) {
    return false;
  }

  const [a, b] = octets;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
};

const isLoopbackOrPrivateIpv6 = (hostname: string) => {
  const normalized = normalizeHost(hostname);
  return (
    normalized === '::1' ||
    normalized === '0:0:0:0:0:0:0:1' ||
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe8') ||
    normalized.startsWith('fe9') ||
    normalized.startsWith('fea') ||
    normalized.startsWith('feb')
  );
};

const isLoopbackHostname = (hostname: string) => {
  const normalized = normalizeHost(hostname);
  return normalized === 'localhost' || normalized.endsWith('.localhost');
};

const sanitizeUrl = (url: URL) => {
  const sanitized = new URL(url.toString());
  sanitized.username = '';
  sanitized.password = '';
  sanitized.search = '';
  sanitized.hash = '';
  return sanitized.toString();
};

const validationMessage = (failure: NetworkLinkValidationFailure | null) => {
  switch (failure) {
    case 'invalid-url':
      return 'External links must be valid absolute HTTPS URLs.';
    case 'insecure-scheme':
      return 'External links must use HTTPS. HTTP and custom schemes are blocked.';
    case 'embedded-credentials':
      return 'External links cannot include embedded usernames or passwords.';
    case 'loopback-host':
      return 'External links cannot target localhost or loopback hosts.';
    case 'private-ip':
      return 'External links cannot target private or link-local IP addresses.';
    default:
      return 'External links open in the system browser over HTTPS only; Lumina does not proxy user URLs.';
  }
};

export const validateExternalUrl = (value: string | URL): NetworkLinkValidationResult => {
  let parsed: URL;
  try {
    parsed = value instanceof URL ? new URL(value.toString()) : new URL(value.trim());
  } catch {
    return {
      allowed: false,
      normalizedUrl: null,
      sanitizedUrl: null,
      failure: 'invalid-url',
      userMessage: validationMessage('invalid-url'),
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      allowed: false,
      normalizedUrl: null,
      sanitizedUrl: sanitizeUrl(parsed),
      failure: 'insecure-scheme',
      userMessage: validationMessage('insecure-scheme'),
    };
  }

  if (parsed.username || parsed.password) {
    return {
      allowed: false,
      normalizedUrl: null,
      sanitizedUrl: sanitizeUrl(parsed),
      failure: 'embedded-credentials',
      userMessage: validationMessage('embedded-credentials'),
    };
  }

  if (isLoopbackHostname(parsed.hostname)) {
    return {
      allowed: false,
      normalizedUrl: null,
      sanitizedUrl: sanitizeUrl(parsed),
      failure: 'loopback-host',
      userMessage: validationMessage('loopback-host'),
    };
  }

  if (isLoopbackOrPrivateIpv4(parsed.hostname) || isLoopbackOrPrivateIpv6(parsed.hostname)) {
    return {
      allowed: false,
      normalizedUrl: null,
      sanitizedUrl: sanitizeUrl(parsed),
      failure: 'private-ip',
      userMessage: validationMessage('private-ip'),
    };
  }

  return {
    allowed: true,
    normalizedUrl: parsed.toString(),
    sanitizedUrl: sanitizeUrl(parsed),
    failure: null,
    userMessage: validationMessage(null),
  };
};

export const describeNetworkLinkPolicy = () =>
  'Network: no embedded HTTP client, HTTPS-only external browser links, no in-app proxying.';

export const createNetworkSecurityDiagnostics = () => ({
  outboundClient: NETWORK_LINK_POLICY.outboundClient,
  allowedSchemes: [...NETWORK_LINK_POLICY.externalLinks.allowedSchemes],
  proxyMode: NETWORK_LINK_POLICY.externalLinks.proxyMode,
  openTarget: NETWORK_LINK_POLICY.externalLinks.openTarget,
  tlsPinning: NETWORK_LINK_POLICY.tls.pinning,
  certificateValidation: NETWORK_LINK_POLICY.tls.certificateValidation,
});

export const openValidatedExternalUrl = async (
  value: string | URL,
  opener: (url: string) => Promise<boolean>,
) => {
  const validation = validateExternalUrl(value);
  if (!validation.allowed || !validation.normalizedUrl) {
    return {
      ok: false,
      ...validation,
    };
  }

  const opened = await opener(validation.normalizedUrl);
  return {
    ok: opened,
    ...validation,
    userMessage: opened
      ? validation.userMessage
      : 'Lumina could not hand the link to the system browser. No network request was sent from the app.',
  };
};

export type NetworkLinkFixture = {
  id: string;
  url: string;
};

export const materializeNetworkLinkFixture = (fixture: NetworkLinkFixture) => {
  const validation = validateExternalUrl(fixture.url);
  return {
    id: fixture.id,
    url: fixture.url,
    allowed: validation.allowed,
    normalizedUrl: validation.normalizedUrl,
    sanitizedUrl: validation.sanitizedUrl,
    failure: validation.failure,
    userMessage: validation.userMessage,
    proxyMode: NETWORK_LINK_POLICY.externalLinks.proxyMode,
    openTarget: NETWORK_LINK_POLICY.externalLinks.openTarget,
    tlsPinning: NETWORK_LINK_POLICY.tls.pinning,
  };
};
