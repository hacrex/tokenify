import React from 'react';
import { Link } from 'react-router-dom';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';

const NotFound: React.FC = () => (
  <Layout>
    <div className="container mx-auto max-w-3xl px-4 py-16 md:py-24">
      <h1 className="font-display text-4xl font-extrabold md:text-5xl">Page not found</h1>
      <p className="mt-3 text-muted-foreground">The address you opened does not exist. Check the link, or go back to the start.</p>
      <Button asChild className="mt-6">
        <Link to="/">Go to the home page</Link>
      </Button>
    </div>
  </Layout>
);

export default NotFound;
