import { useState } from 'react';
import { Link } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery } from '@tanstack/react-query';

// Define shipping regions with comprehensive data
const SHIPPING_REGIONS = [
  {
    id: 'hk',
    name: 'Hong Kong',
    flag: '🇭🇰',
    currency: 'HK$',
    freeShippingThreshold: 500,
    countries: ['Hong Kong'],
    methodsCount: 4,
    isActive: true
  },
  {
    id: 'us',
    name: 'United States',
    flag: '🇺🇸',
    currency: 'US$',
    freeShippingThreshold: 75,
    countries: ['United States'],
    methodsCount: 3,
    isActive: true
  },
  {
    id: 'uk',
    name: 'United Kingdom',
    flag: '🇬🇧',
    currency: '£',
    freeShippingThreshold: 50,
    countries: ['United Kingdom', 'England', 'Scotland', 'Wales', 'Northern Ireland'],
    methodsCount: 3,
    isActive: true
  },
  {
    id: 'au',
    name: 'Australia',
    flag: '🇦🇺',
    currency: 'AU$',
    freeShippingThreshold: 100,
    countries: ['Australia'],
    methodsCount: 2,
    isActive: true
  },
  {
    id: 'ca',
    name: 'Canada',
    flag: '🇨🇦',
    currency: 'CA$',
    freeShippingThreshold: 100,
    countries: ['Canada'],
    methodsCount: 2,
    isActive: true
  },
  {
    id: 'sg',
    name: 'Singapore',
    flag: '🇸🇬',
    currency: 'S$',
    freeShippingThreshold: 80,
    countries: ['Singapore'],
    methodsCount: 3,
    isActive: true
  },
  {
    id: 'cl',
    name: 'Chile',
    flag: '🇨🇱',
    currency: 'CLP$',
    freeShippingThreshold: 50000,
    countries: ['Chile'],
    methodsCount: 1,
    isActive: true
  },
  {
    id: 'eu',
    name: 'European Union',
    flag: '🇪🇺',
    currency: '€',
    freeShippingThreshold: 60,
    countries: ['Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'Belgium', 'Austria', 'Portugal'],
    methodsCount: 4,
    isActive: false
  },
  {
    id: 'asia',
    name: 'Asia Pacific',
    flag: '🌏',
    currency: 'US$',
    freeShippingThreshold: 100,
    countries: ['Japan', 'South Korea', 'Taiwan', 'Malaysia', 'Thailand', 'Philippines', 'Indonesia'],
    methodsCount: 2,
    isActive: false
  }
];

export default function ShippingRegions() {
  const [search, setSearch] = useState('');

  // Filter regions based on search
  const filteredRegions = SHIPPING_REGIONS.filter(region =>
    region.name.toLowerCase().includes(search.toLowerCase()) ||
    region.countries.some(country => country.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Shipping Regions</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage shipping regions and their available delivery methods
          </p>
        </div>
      </div>

      <main className="space-y-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Available Shipping Regions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
              <div className="relative flex-1 max-w-md">
                <Input
                  type="text"
                  placeholder="Search regions or countries..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
                <i className="ri-search-line absolute left-3 top-2.5 text-gray-400"></i>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Active</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                  <span>Inactive</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredRegions.map((region) => (
                <Card key={region.id} className="relative overflow-hidden hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    {/* Status indicator */}
                    <div className="absolute top-4 right-4">
                      <div className={`w-3 h-3 rounded-full ${region.isActive ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                    </div>

                    {/* Region header */}
                    <div className="flex items-center gap-3 mb-4">
                      <div className="text-3xl">{region.flag}</div>
                      <div>
                        <h3 className="font-semibold text-lg text-gray-900 dark:text-gray-100">
                          {region.name}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {region.countries.length} {region.countries.length === 1 ? 'country' : 'countries'}
                        </p>
                      </div>
                    </div>

                    {/* Region details */}
                    <div className="space-y-3 mb-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Currency:</span>
                        <Badge variant="secondary">{region.currency}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Free shipping:</span>
                        <span className="text-sm font-medium">{region.currency}{region.freeShippingThreshold.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Shipping methods:</span>
                        <Badge variant="outline">{region.methodsCount} methods</Badge>
                      </div>
                    </div>

                    {/* Countries list */}
                    <div className="mb-4">
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Coverage:</p>
                      <div className="flex flex-wrap gap-1">
                        {region.countries.slice(0, 3).map((country) => (
                          <Badge key={country} variant="outline" className="text-xs">
                            {country}
                          </Badge>
                        ))}
                        {region.countries.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{region.countries.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Action button */}
                    <Link href={`/shipping/${region.id}`}>
                      <Button 
                        className="w-full" 
                        variant={region.isActive ? "default" : "outline"}
                        disabled={!region.isActive}
                      >
                        <i className="ri-truck-line mr-2"></i>
                        {region.isActive ? 'Manage Shipping Methods' : 'Coming Soon'}
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>

            {filteredRegions.length === 0 && (
              <div className="text-center py-12">
                <i className="ri-map-2-line text-4xl text-gray-300 dark:text-gray-600 mb-4"></i>
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  No regions found
                </h3>
                <p className="text-gray-500 dark:text-gray-400">
                  {search ? "Try adjusting your search criteria" : "No shipping regions available"}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                  <i className="ri-global-line text-blue-600 dark:text-blue-400"></i>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Total Regions</p>
                  <p className="text-xl font-semibold">{SHIPPING_REGIONS.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                  <i className="ri-check-line text-green-600 dark:text-green-400"></i>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Active Regions</p>
                  <p className="text-xl font-semibold">{SHIPPING_REGIONS.filter(r => r.isActive).length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                  <i className="ri-earth-line text-purple-600 dark:text-purple-400"></i>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Countries Covered</p>
                  <p className="text-xl font-semibold">
                    {SHIPPING_REGIONS.reduce((acc, region) => acc + region.countries.length, 0)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-100 dark:bg-orange-900 rounded-lg">
                  <i className="ri-truck-line text-orange-600 dark:text-orange-400"></i>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Shipping Methods</p>
                  <p className="text-xl font-semibold">
                    {SHIPPING_REGIONS.reduce((acc, region) => acc + region.methodsCount, 0)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  );
}