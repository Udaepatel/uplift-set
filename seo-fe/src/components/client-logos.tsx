const ClientLogos = () => {
  const logos = Array.from({ length: 4 }, (_, i) => i + 1);

  return (
    <div className="w-full py-12 px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-center gap-8 md:gap-16 flex-wrap opacity-60">
          {logos.map((logo) => (
            <div
              key={logo}
              className="flex items-center justify-center h-12 w-32 bg-gray-100 rounded-lg"
            >
              <span className="text-gray-400 text-sm font-medium">
                Logoforum
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ClientLogos;

