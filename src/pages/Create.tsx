
import React from 'react';
import Layout from '@/components/Layout';
import TokenCreationWizard from '@/components/TokenCreationWizard';

const Create: React.FC = () => {
  return (
    <Layout>
      <div className="container mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold mb-8 text-center">Create Your Token</h1>
        <TokenCreationWizard />
      </div>
    </Layout>
  );
};

export default Create;
