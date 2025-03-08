import React from 'react';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
const Dashboard: React.FC = () => {
  return <Layout>
      <div className="container mx-auto px-4 py-12 my-[40px]">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-3 text-gradient mx-[240px] my-[39px] px-[50px] py-0">My Tokens</h1>
        </div>
        
        <div className="bg-card rounded-xl shadow-sm border border-border p-6">
          <div className="text-center py-12">
            <h3 className="text-xl font-medium mb-4">No tokens created yet</h3>
            <p className="text-muted-foreground mb-6">
              Create your first token to see it here
            </p>
            <Button asChild>
              <Link to="/create">
                <Plus className="mr-2 h-4 w-4" /> Create Token
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </Layout>;
};
export default Dashboard;