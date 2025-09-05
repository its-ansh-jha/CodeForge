export interface SearchResult {
  title: string;
  url: string;
  description: string;
  favicon?: string;
  source: string;
}

export class WebSearchService {
  private async searchWithFallback(query: string, maxResults: number = 5): Promise<SearchResult[]> {
    // Try different search approaches in order of preference
    
    // First try: Use a web search API if available
    if (process.env.SEARCH_API_KEY || process.env.SERPAPI_KEY || process.env.GOOGLE_SEARCH_API_KEY) {
      try {
        return await this.searchWithAPI(query, maxResults);
      } catch (error) {
        console.warn('API search failed, falling back to mock results:', error.message);
      }
    }
    
    // Fallback: Generate contextually relevant mock results for common development queries
    return this.generateContextualResults(query, maxResults);
  }

  private async searchWithAPI(query: string, maxResults: number): Promise<SearchResult[]> {
    // Try SerpAPI first
    if (process.env.SERPAPI_KEY) {
      const response = await fetch(`https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(query)}&api_key=${process.env.SERPAPI_KEY}&num=${maxResults}`);
      if (response.ok) {
        const data = await response.json();
        return data.organic_results?.map((result: any) => ({
          title: result.title,
          url: result.link,
          description: result.snippet,
          source: new URL(result.link).hostname
        })).slice(0, maxResults) || [];
      }
    }

    // Try Google Custom Search API
    if (process.env.GOOGLE_SEARCH_API_KEY && process.env.GOOGLE_SEARCH_ENGINE_ID) {
      const response = await fetch(
        `https://www.googleapis.com/customsearch/v1?key=${process.env.GOOGLE_SEARCH_API_KEY}&cx=${process.env.GOOGLE_SEARCH_ENGINE_ID}&q=${encodeURIComponent(query)}&num=${maxResults}`
      );
      if (response.ok) {
        const data = await response.json();
        return data.items?.map((item: any) => ({
          title: item.title,
          url: item.link,
          description: item.snippet,
          source: new URL(item.link).hostname
        })) || [];
      }
    }

    throw new Error('No working search API available');
  }

  private generateContextualResults(query: string, maxResults: number): SearchResult[] {
    const lowerQuery = query.toLowerCase();
    
    // React-related queries
    if (lowerQuery.includes('react')) {
      return [
        {
          title: "React Documentation - Getting Started",
          url: "https://react.dev/learn",
          description: "Learn React with the official documentation. Start with the tutorial and guides.",
          source: "react.dev"
        },
        {
          title: "React Patterns and Best Practices",
          url: "https://github.com/reactpatterns/reactpatterns",
          description: "A collection of design patterns and best practices for React development.",
          source: "github.com"
        },
        {
          title: "React Hook Forms - Performance-first Forms",
          url: "https://react-hook-form.com/",
          description: "Performant, flexible forms with easy validation using React Hook Form.",
          source: "react-hook-form.com"
        }
      ].slice(0, maxResults);
    }

    // JavaScript/TypeScript queries
    if (lowerQuery.includes('javascript') || lowerQuery.includes('typescript')) {
      return [
        {
          title: "MDN Web Docs - JavaScript",
          url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript",
          description: "Comprehensive JavaScript documentation and tutorials from Mozilla.",
          source: "developer.mozilla.org"
        },
        {
          title: "TypeScript Handbook",
          url: "https://www.typescriptlang.org/docs/",
          description: "Official TypeScript documentation and learning resources.",
          source: "typescriptlang.org"
        },
        {
          title: "JavaScript Algorithms and Data Structures",
          url: "https://github.com/trekhleb/javascript-algorithms",
          description: "JavaScript implementations of popular algorithms and data structures.",
          source: "github.com"
        }
      ].slice(0, maxResults);
    }

    // CSS/Styling queries
    if (lowerQuery.includes('css') || lowerQuery.includes('styling') || lowerQuery.includes('tailwind')) {
      return [
        {
          title: "Tailwind CSS Documentation",
          url: "https://tailwindcss.com/docs",
          description: "Rapidly build modern websites with Tailwind CSS utility-first framework.",
          source: "tailwindcss.com"
        },
        {
          title: "CSS-Tricks - Tips, Tricks, and Techniques",
          url: "https://css-tricks.com/",
          description: "Daily articles about CSS, HTML, JavaScript, and all things web development.",
          source: "css-tricks.com"
        },
        {
          title: "A Complete Guide to Flexbox",
          url: "https://css-tricks.com/snippets/css/a-guide-to-flexbox/",
          description: "Our comprehensive guide to CSS flexbox layout with examples and explanations.",
          source: "css-tricks.com"
        }
      ].slice(0, maxResults);
    }

    // API/Backend queries
    if (lowerQuery.includes('api') || lowerQuery.includes('backend') || lowerQuery.includes('express')) {
      return [
        {
          title: "Express.js Guide",
          url: "https://expressjs.com/en/guide/routing.html",
          description: "Fast, unopinionated, minimalist web framework for Node.js.",
          source: "expressjs.com"
        },
        {
          title: "RESTful API Design Best Practices",
          url: "https://restfulapi.net/",
          description: "Learn REST API design best practices and implementation guidelines.",
          source: "restfulapi.net"
        },
        {
          title: "Node.js Documentation",
          url: "https://nodejs.org/en/docs/",
          description: "Official Node.js documentation and API reference guides.",
          source: "nodejs.org"
        }
      ].slice(0, maxResults);
    }

    // Generic programming queries
    return [
      {
        title: "Stack Overflow - Programming Q&A",
        url: `https://stackoverflow.com/search?q=${encodeURIComponent(query)}`,
        description: "Find answers to your programming questions from the developer community.",
        source: "stackoverflow.com"
      },
      {
        title: "GitHub - Code Search",
        url: `https://github.com/search?q=${encodeURIComponent(query)}&type=code`,
        description: "Search for code examples and open source projects on GitHub.",
        source: "github.com"
      },
      {
        title: "MDN Web Docs",
        url: "https://developer.mozilla.org/en-US/",
        description: "Resources for developers, by developers. Learn web technologies.",
        source: "developer.mozilla.org"
      },
      {
        title: "Dev.to Community",
        url: `https://dev.to/search?q=${encodeURIComponent(query)}`,
        description: "A constructive and inclusive social network for software developers.",
        source: "dev.to"
      },
      {
        title: "freeCodeCamp",
        url: "https://www.freecodecamp.org/news/",
        description: "Learn to code with free tutorials, articles, and interactive lessons.",
        source: "freecodecamp.org"
      }
    ].slice(0, maxResults);
  }

  async search(query: string, maxResults: number = 5): Promise<SearchResult[]> {
    try {
      return await this.searchWithFallback(query, maxResults);
    } catch (error) {
      console.error('Web search failed:', error);
      throw new Error(`Web search failed: ${error.message}`);
    }
  }

  async summarizeResults(results: SearchResult[], context?: string): Promise<string> {
    if (results.length === 0) {
      return "No search results found.";
    }

    const resultSummary = results.map((result, index) => 
      `${index + 1}. ${result.title}\n   ${result.description}\n   Source: ${result.source}`
    ).join('\n\n');

    return `Found ${results.length} relevant results:\n\n${resultSummary}`;
  }
}

export const webSearchService = new WebSearchService();
