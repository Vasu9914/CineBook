import React from 'react';
import { ProtectedRoute } from './ProtectedRoute';

export const AdminRoute = ({ children }) => (
  <ProtectedRoute adminOnly>{children}</ProtectedRoute>
);
