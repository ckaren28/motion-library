import { PageHead } from '../components/Specimen';
import { Tuner } from '../components/Tuner';

export function Springs() {
  return (
    <div className="page">
      <PageHead
        title="Springs"
        line="Every element in this library names one of five springs. Change one here and everything using it changes with it."
      />
      <div className="springs-wrap">
        <Tuner />
      </div>
    </div>
  );
}
