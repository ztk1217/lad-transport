// Network interceptor for better external device connectivity
export class NetworkInterceptor {
  static init() {
    // Add connection status monitoring
    this.monitorConnection();
    
    // Add retry logic for failed requests
    this.setupRetryLogic();
    
    // Handle Replit domain redirects
    this.handleReplitDomains();
  }

  private static monitorConnection() {
    // Monitor network connection changes
    window.addEventListener('online', () => {
      console.log('🌐 Conexão restabelecida');
      // Retry any pending requests
      this.retryPendingRequests();
    });

    window.addEventListener('offline', () => {
      console.log('⚠️ Conexão perdida');
    });
  }

  private static setupRetryLogic() {
    // Override fetch with retry logic
    const originalFetch = window.fetch;
    
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const maxRetries = 3;
      let lastError: Error | null = null;
      
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          const response = await originalFetch(input, init);
          
          // If successful, return response
          if (response.ok || response.status < 500) {
            return response;
          }
          
          // If server error, retry
          if (attempt < maxRetries) {
            console.log(`🔄 Tentativa ${attempt}/${maxRetries} falhou, tentando novamente...`);
            await this.delay(attempt * 1000); // Progressive delay
            continue;
          }
          
          return response;
        } catch (error) {
          lastError = error as Error;
          
          if (attempt < maxRetries) {
            console.log(`🔄 Erro na tentativa ${attempt}/${maxRetries}: ${lastError.message}`);
            await this.delay(attempt * 1000);
            continue;
          }
          
          throw lastError;
        }
      }
      
      throw lastError || new Error('Max retries exceeded');
    };
  }

  private static handleReplitDomains() {
    // Handle Replit domain redirects and CORS issues
    const currentHost = window.location.host;
    
    if (currentHost.includes('replit.')) {
      console.log('🔧 Configurando interceptador para domínio Replit');
      
      // Add base URL handling for API requests
      const originalFetch = window.fetch;
      window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        // Ensure absolute URLs for Replit
        if (typeof input === 'string' && input.startsWith('/api/')) {
          input = `${window.location.origin}${input}`;
        }
        
        // Add Replit-specific headers
        const headers = new Headers(init?.headers);
        headers.set('X-Replit-External-Access', 'true');
        
        return originalFetch(input, {
          ...init,
          headers,
          credentials: 'include',
        });
      };
    }
  }

  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private static retryPendingRequests() {
    // Trigger re-fetch for any failed queries
    window.dispatchEvent(new CustomEvent('network-reconnected'));
  }
}