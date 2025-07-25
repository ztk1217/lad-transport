// Helper for Replit domain handling and external access
export class ReplitDomainHelper {
  static getCurrentDomain(): string {
    return window.location.host;
  }

  static isReplitDomain(): boolean {
    const host = this.getCurrentDomain();
    return host.includes('replit.') || host.includes('repl.');
  }

  static getApiBaseUrl(): string {
    // Always use current origin for API calls
    return window.location.origin;
  }

  static addReplitHeaders(headers: HeadersInit = {}): HeadersInit {
    const newHeaders = new Headers(headers);
    
    if (this.isReplitDomain()) {
      newHeaders.set('X-Replit-External-Access', 'true');
      newHeaders.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      newHeaders.set('Pragma', 'no-cache');
      newHeaders.set('Expires', '0');
    }
    
    return newHeaders;
  }

  static logConnectionInfo(): void {
    console.log('🌐 Informações de conexão:');
    console.log('  - Domínio:', this.getCurrentDomain());
    console.log('  - É Replit:', this.isReplitDomain());
    console.log('  - API Base:', this.getApiBaseUrl());
    console.log('  - Online:', navigator.onLine);
    console.log('  - Connection:', (navigator as any).connection?.effectiveType || 'Unknown');
  }
}

// Initialize connection logging
if (typeof window !== 'undefined') {
  ReplitDomainHelper.logConnectionInfo();
}