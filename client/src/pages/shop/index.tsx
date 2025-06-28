import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Search, ShoppingCart, Star, Heart, ChevronLeft, ChevronRight, LogOut } from 'lucide-react';
import { formatPrice } from '@/lib/utils';

export default function Shop() {
  // API queries
  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ['/api/shop/products'],
  });

  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['/api/shop/categories'],
  });

  const { data: bannerSlides = [], isLoading: bannerSlidesLoading } = useQuery({
    queryKey: ['/api/banner-slides'],
  });

  // Loading state - only show skeleton if we're loading AND don't have data yet
  if (productsLoading && (!products || products.length === 0)) {
    return (
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <div className="h-48 bg-gray-200 rounded-t-lg"></div>
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="h-3 bg-gray-200 rounded w-full mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-2/3"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="p-8">
        <h1 className="text-4xl font-bold mb-6">Shop Test</h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="p-4">
            <h3 className="font-semibold">Products loaded:</h3>
            <p className="text-2xl font-bold text-green-600">{products?.length || 0}</p>
          </Card>
          <Card className="p-4">
            <h3 className="font-semibold">Categories loaded:</h3>
            <p className="text-2xl font-bold text-blue-600">{categories?.length || 0}</p>
          </Card>
          <Card className="p-4">
            <h3 className="font-semibold">Banner slides loaded:</h3>
            <p className="text-2xl font-bold text-purple-600">{bannerSlides?.length || 0}</p>
          </Card>
        </div>
        
        <div className="mt-8">
          <h2 className="text-2xl font-bold mb-4">Sample Products ({products?.length || 0})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products?.slice(0, 8).map(product => (
              <Card key={product.id} className="bg-white shadow-md hover:shadow-lg transition-shadow">
                <div className="p-4">
                  <h3 className="font-semibold mb-2">{product.name}</h3>
                  <p className="text-gray-600 text-sm mb-2">{product.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold text-green-600">
                      {formatPrice(product.price)}
                    </span>
                    {product.comparePrice && product.comparePrice > product.price && (
                      <span className="text-sm text-gray-500 line-through">
                        {formatPrice(product.comparePrice)}
                      </span>
                    )}
                  </div>
                  <Button className="w-full mt-3" size="sm">
                    Add to Cart
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}