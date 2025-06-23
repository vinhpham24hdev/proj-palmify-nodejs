import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Copy, ExternalLink, Code, Book } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ApiEndpoint {
  method: string;
  path: string;
  description: string;
  parameters?: any;
  requestBody?: any;
  responses?: any;
}

export default function ApiDocsPage() {
  const [apiSpec, setApiSpec] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetch('/api/spec')
      .then(response => response.json())
      .then(data => {
        setApiSpec(data);
        setLoading(false);
      })
      .catch(error => {
        console.error('Failed to load API specification:', error);
        setLoading(false);
      });
  }, []);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: "Code snippet copied to clipboard",
    });
  };

  const getMethodColor = (method: string) => {
    switch (method.toUpperCase()) {
      case 'GET': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'POST': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'PUT': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'DELETE': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!apiSpec) {
    return (
      <div className="p-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Code className="h-5 w-5" />
              API Documentation
            </CardTitle>
            <CardDescription>
              Failed to load API specification. Please try again later.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const endpoints: ApiEndpoint[] = [];
  Object.entries(apiSpec.paths || {}).forEach(([path, methods]: [string, any]) => {
    Object.entries(methods).forEach(([method, details]: [string, any]) => {
      endpoints.push({
        method: method.toUpperCase(),
        path,
        description: details.description || details.summary || '',
        parameters: details.parameters,
        requestBody: details.requestBody,
        responses: details.responses
      });
    });
  });

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <Book className="h-8 w-8" />
          API Documentation
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Complete reference for the {apiSpec.info?.title || 'E-commerce API'} v{apiSpec.info?.version || '1.0.0'}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Base URL</CardTitle>
              <CardDescription>All API requests should be made to:</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-900 rounded-lg font-mono text-sm">
                <code>{window.location.origin}</code>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(window.location.origin)}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Available Endpoints</CardTitle>
              <CardDescription>
                {endpoints.length} endpoints available for API integration
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-96">
                <div className="space-y-4">
                  {endpoints.map((endpoint, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge className={getMethodColor(endpoint.method)}>
                          {endpoint.method}
                        </Badge>
                        <code className="text-sm font-mono">{endpoint.path}</code>
                      </div>
                      {endpoint.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                          {endpoint.description}
                        </p>
                      )}
                      
                      {endpoint.path === '/api/products' && endpoint.method === 'GET' && (
                        <div className="space-y-2">
                          <h4 className="font-medium text-sm">Query Parameters:</h4>
                          <div className="text-xs font-mono bg-gray-50 dark:bg-gray-900 p-2 rounded">
                            ?collection=string (optional) - Filter products by collection name
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Quick Examples</CardTitle>
              <CardDescription>Common API usage patterns</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">Get all products</h4>
                <div className="relative">
                  <pre className="text-xs bg-gray-50 dark:bg-gray-900 p-3 rounded overflow-x-auto">
                    <code>{`curl -X GET "${window.location.origin}/api/products"`}</code>
                  </pre>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute top-1 right-1"
                    onClick={() => copyToClipboard(`curl -X GET "${window.location.origin}/api/products"`)}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              <Separator />

              <div>
                <h4 className="font-medium mb-2">Filter by collection ID</h4>
                <div className="relative">
                  <pre className="text-xs bg-gray-50 dark:bg-gray-900 p-3 rounded overflow-x-auto">
                    <code>{`curl -X GET "${window.location.origin}/api/products?collectionId=2"`}</code>
                  </pre>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute top-1 right-1"
                    onClick={() => copyToClipboard(`curl -X GET "${window.location.origin}/api/products?collectionId=2"`)}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              <Separator />

              <div>
                <h4 className="font-medium mb-2">Filter by collection name</h4>
                <div className="relative">
                  <pre className="text-xs bg-gray-50 dark:bg-gray-900 p-3 rounded overflow-x-auto">
                    <code>{`curl -X GET "${window.location.origin}/api/products?collection=Summer"`}</code>
                  </pre>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute top-1 right-1"
                    onClick={() => copyToClipboard(`curl -X GET "${window.location.origin}/api/products?collection=Summer"`)}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              <Separator />

              <div>
                <h4 className="font-medium mb-2">Get all collections</h4>
                <div className="relative">
                  <pre className="text-xs bg-gray-50 dark:bg-gray-900 p-3 rounded overflow-x-auto">
                    <code>{`curl -X GET "${window.location.origin}/api/collections"`}</code>
                  </pre>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute top-1 right-1"
                    onClick={() => copyToClipboard(`curl -X GET "${window.location.origin}/api/collections"`)}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Resources</CardTitle>
              <CardDescription>Additional API documentation</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => window.open('/api/spec', '_blank')}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                View OpenAPI Specification
              </Button>
              <Button 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => copyToClipboard(JSON.stringify(apiSpec, null, 2))}
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy Full API Spec
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}