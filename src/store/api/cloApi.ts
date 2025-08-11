import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '../index';

// Define common types (will be expanded as we build more features)
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'manager' | 'analyst' | 'viewer';
  isActive: boolean;
  lastLogin?: string;
}

export interface Portfolio {
  id: string;
  name: string;
  description: string;
  totalAssets: number;
  totalValue: number;
  createdDate: string;
  lastUpdated: string;
  status: 'active' | 'inactive' | 'pending';
}

export interface Asset {
  id: string;
  name: string;
  cusip: string;
  rating: string;
  industry: string;
  country: string;
  parAmount: number;
  currentPrice: number;
  maturityDate: string;
  interestRate: number;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  user: User;
}

// Create the main API slice
export const cloApi = createApi({
  reducerPath: 'cloApi',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api/v1/',
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.tokens?.accessToken;
      
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
      
      headers.set('content-type', 'application/json');
      return headers;
    },
  }),
  tagTypes: [
    'User',
    'Portfolio', 
    'Asset',
    'Calculation',
    'SystemHealth',
    'Report'
  ],
  endpoints: (builder) => ({
    // Authentication endpoints
    login: builder.mutation<ApiResponse<LoginResponse>, LoginRequest>({
      query: (credentials) => ({
        url: 'auth/login',
        method: 'POST',
        body: credentials,
      }),
      invalidatesTags: ['User'],
    }),

    logout: builder.mutation<ApiResponse<void>, void>({
      query: () => ({
        url: 'auth/logout',
        method: 'POST',
      }),
      invalidatesTags: ['User'],
    }),

    getCurrentUser: builder.query<ApiResponse<User>, void>({
      query: () => 'auth/me',
      providesTags: ['User'],
    }),

    // Portfolio endpoints
    getPortfolios: builder.query<ApiResponse<Portfolio[]>, void>({
      query: () => 'portfolios',
      providesTags: ['Portfolio'],
    }),

    getPortfolio: builder.query<ApiResponse<Portfolio>, string>({
      query: (id) => `portfolios/${id}`,
      providesTags: (result, error, id) => [{ type: 'Portfolio', id }],
    }),

    // Asset endpoints
    getAssets: builder.query<ApiResponse<Asset[]>, { portfolioId?: string; filters?: Record<string, any> }>({
      query: ({ portfolioId, filters = {} }) => ({
        url: portfolioId ? `portfolios/${portfolioId}/assets` : 'assets',
        params: filters,
      }),
      providesTags: ['Asset'],
    }),

    // System health endpoint
    getSystemHealth: builder.query<ApiResponse<{
      status: string;
      uptime: number;
      activeUsers: number;
      systemAlerts: number;
    }>, void>({
      query: () => 'monitoring/health',
      providesTags: ['SystemHealth'],
    }),
  }),
});

// Export hooks for use in components
export const {
  useLoginMutation,
  useLogoutMutation,
  useGetCurrentUserQuery,
  useGetPortfoliosQuery,
  useGetPortfolioQuery,
  useGetAssetsQuery,
  useGetSystemHealthQuery,
} = cloApi;