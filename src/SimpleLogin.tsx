import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Alert,
  Container,
  Stack
} from '@mui/material';

const SimpleLogin: React.FC = () => {
  const [username, setUsername] = useState('demo@clo-system.com');
  const [password, setPassword] = useState('demo12345');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{type: 'success' | 'error', message: string} | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch('http://localhost:8000/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: username,
          password: password
        })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setResult({
          type: 'success',
          message: `Welcome ${data.user.full_name}! Role: ${data.user.role}. Token expires in ${data.expires_in} seconds.`
        });
        // Store token for future use
        localStorage.setItem('access_token', data.access_token);
        localStorage.setItem('user_data', JSON.stringify(data.user));
      } else {
        setResult({
          type: 'error',
          message: data.detail || 'Login failed'
        });
      }
    } catch (error) {
      setResult({
        type: 'error',
        message: `Connection error: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ mt: 8 }}>
      <Card>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h4" component="h1" gutterBottom align="center">
            CLO Management System
          </Typography>
          
          <Box component="form" onSubmit={handleLogin}>
            <Stack spacing={3}>
              <TextField
                label="Email/Username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                fullWidth
                required
              />
              
              <TextField
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                fullWidth
                required
              />
              
              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={loading}
              >
                {loading ? 'Signing In...' : 'Sign In'}
              </Button>
            </Stack>
          </Box>
          
          {result && (
            <Box sx={{ mt: 3 }}>
              <Alert severity={result.type}>
                {result.message}
              </Alert>
            </Box>
          )}
          
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" gutterBottom>
              Test Accounts:
            </Typography>
            <Typography variant="body2">
              <strong>Demo User:</strong><br />
              Email: demo@clo-system.com<br />
              Password: demo12345
            </Typography>
            <Typography variant="body2" sx={{ mt: 1 }}>
              <strong>Admin User:</strong><br />
              Email: admin@clo-system.com<br />
              Password: admin123
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};

export default SimpleLogin;