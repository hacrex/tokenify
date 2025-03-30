
import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Check, X } from 'lucide-react';
import { getSubscriptionPlans, setUserSubscriptionPlan, getUserSubscriptionPlan } from '@/services/tokenService';
import { SubscriptionPlan } from '@/types/token';
import { useToast } from '@/hooks/use-toast';

const PricingPlans: React.FC = () => {
  const { toast } = useToast();
  const plans = getSubscriptionPlans();
  const currentPlan = getUserSubscriptionPlan();

  const handleSelectPlan = (plan: SubscriptionPlan) => {
    setUserSubscriptionPlan(plan);
    toast({
      title: "Subscription Updated",
      description: `You've successfully switched to the ${plans[plan].name} plan!`,
    });
  };

  return (
    <div className="container py-12">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-bold mb-2">Choose Your Plan</h2>
        <p className="text-muted-foreground max-w-xl mx-auto">
          Select the right plan that matches your token creation needs
        </p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {Object.values(plans).map((plan) => (
          <Card 
            key={plan.id} 
            className={`flex flex-col ${plan.highlighted ? 'ring-2 ring-primary relative' : ''}`}
          >
            {plan.highlighted && (
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-primary text-primary-foreground px-4 py-1 rounded-full text-sm font-medium">
                Popular
              </div>
            )}
            
            <CardHeader>
              <CardTitle>{plan.name}</CardTitle>
              <CardDescription>{plan.description}</CardDescription>
              <div className="mt-4">
                <span className="text-3xl font-bold">${plan.price}</span>
                <span className="text-muted-foreground">/{plan.period}</span>
              </div>
            </CardHeader>
            
            <CardContent className="flex-grow">
              <ul className="space-y-3">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-center">
                    {feature.included ? (
                      <Check className="h-5 w-5 text-green-500 mr-2" />
                    ) : (
                      <X className="h-5 w-5 text-muted-foreground mr-2" />
                    )}
                    <span className={!feature.included ? "text-muted-foreground" : ""}>
                      {feature.name}
                    </span>
                  </li>
                ))}
                <li className="flex items-center mt-4">
                  <Check className="h-5 w-5 text-green-500 mr-2" />
                  <span className="font-medium">
                    {plan.tokenAllowance} tokens/month
                  </span>
                </li>
              </ul>
            </CardContent>
            
            <CardFooter>
              <Button 
                variant={currentPlan === plan.id ? "outline" : "default"} 
                className="w-full"
                onClick={() => handleSelectPlan(plan.id)}
                disabled={currentPlan === plan.id}
              >
                {currentPlan === plan.id ? "Current Plan" : "Select Plan"}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default PricingPlans;
