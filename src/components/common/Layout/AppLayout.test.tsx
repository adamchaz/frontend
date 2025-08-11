import React from 'react';
import { render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { lightTheme } from '../../../theme';
import AppLayout from './AppLayout';

const MockProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeProvider theme={lightTheme}>
    {children}
  </ThemeProvider>
);

test('renders AppLayout with title', () => {
  render(
    <MockProvider>
      <AppLayout>
        <div>Test Content</div>
      </AppLayout>
    </MockProvider>
  );
  
  const titleElement = screen.getByText(/CLO Management System/i);
  expect(titleElement).toBeInTheDocument();
});

test('renders children content', () => {
  render(
    <MockProvider>
      <AppLayout>
        <div>Test Content</div>
      </AppLayout>
    </MockProvider>
  );
  
  const contentElement = screen.getByText(/Test Content/i);
  expect(contentElement).toBeInTheDocument();
});