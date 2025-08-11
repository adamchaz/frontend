import React from 'react';
import { Box } from '@mui/material';

// Temporary placeholder AppLayout - will be properly implemented in Task 3
interface AppLayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        backgroundColor: 'background.default',
      }}
    >
      {/* Temporary header */}
      <Box
        sx={{
          height: 64,
          backgroundColor: 'primary.main',
          color: 'primary.contrastText',
          display: 'flex',
          alignItems: 'center',
          px: 3,
        }}
      >
        <h1 style={{ margin: 0, fontSize: '1.2rem' }}>
          CLO Management System
        </h1>
      </Box>
      
      {/* Main content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
        }}
      >
        {children}
      </Box>
    </Box>
  );
};

export default AppLayout;