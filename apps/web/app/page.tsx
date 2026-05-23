import { FormRenderer } from '../components/FormRenderer';

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col justify-center px-4 sm:px-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-grid-white/[0.02] bg-[length:32px_32px]" />
      
      {/* Decorative gradient blobs */}
      <div className="absolute top-0 -translate-y-12 translate-x-1/3 right-0 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl" />
      <div className="absolute bottom-0 translate-y-1/3 -translate-x-1/4 left-0 w-[30rem] h-[30rem] bg-cyan-500/10 rounded-full blur-3xl" />
      
      <div className="relative z-10 w-full">
        <FormRenderer />
      </div>
    </main>
  );
}
