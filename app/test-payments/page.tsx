"use client"

export default function TestPaymentsPage() {
  return (
    <div className="min-h-screen bg-muted/50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Payment System Test</h1>
          <p className="text-muted-foreground mt-2">
            Use this page to test and debug payment system issues
          </p>
        </div>
        
        <div className="p-6 bg-card rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Payment Testing</h2>
          <p className="text-muted-foreground">
            This page is for testing payment functionality. Use the main course pages to test actual payments.
          </p>
        </div>
        
        <div className="mt-8 p-4 bg-mint/10 border border-mint/30 rounded-lg">
          <h3 className="font-semibold text-mint mb-2">Troubleshooting Tips:</h3>
          <ul className="text-mint text-sm space-y-1">
            <li>• Make sure you have a valid course ID from your database</li>
            <li>• Check that all required environment variables are set</li>
            <li>• Verify that MongoDB is running and accessible</li>
            <li>• Check the browser console and server logs for detailed error messages</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
