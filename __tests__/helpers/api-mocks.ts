import { NextRequest } from 'next/server';

type RequestOptions = {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
};

export function createRequest(path: string, options: RequestOptions = {}) {
  return new NextRequest(new URL(path, 'https://shramko.dev'), options);
}

export function createContext<Params>(params: Params) {
  return { params: Promise.resolve(params) };
}
