export default function Attente() {
  return (
    <div aria-busy="true">
      <span className="attente" />
      <p role="status" className="sr-only">Chargement</p>
      <div className="h-10 w-52 rounded-tuile bg-azur" />
      {[0, 1, 2, 3].map((i) => <div key={i} className="mt-4 h-18 rounded-tuile bg-azur" />)}
    </div>
  );
}
