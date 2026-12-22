import { useState } from 'react';
import { Brain, ArrowUpRight, Equal, AlertTriangle, Activity } from 'lucide-react';
import { evaluateProgression } from '../../utils/strengthProgression';
import type { Readiness } from '../../utils/strengthProgression';
import type { Workout, WorkoutSet } from '../../types/workout';

type Props = {
  exerciseId: string;
  workouts: Workout[];
  sets: WorkoutSet[];
};

const statuses = {
  increase: { label: 'Ready to progress', icon: ArrowUpRight },
  maintain: { label: 'Maintain current load', icon: Equal },
  review: { label: 'Review training load', icon: AlertTriangle },
  insufficient: { label: 'More data needed', icon: Activity }
};

export default function StrengthProgression({
  exerciseId, workouts, sets
}: Props) {
  const [readiness, setReadiness] = useState<Readiness>('unknown');
  const [match, setMatch] = useState('');
  const [technique, setTechnique] = useState('');
  const [increment, setIncrement] = useState('');

  const recommendation = evaluateProgression(exerciseId, workouts, sets, {
    readiness,
    matchClose: match === '' ? null : match === 'yes',
    techniqueGood: technique === '' ? null : technique === 'yes',
    increment: Number(increment)
  });

  const status = statuses[recommendation.status];
  const StatusIcon = status.icon;

  return (
    <section className="panel sp-panel">
      <h3><Brain size={20} /> Smart Training Progression</h3>

      <div className={`sp-status ${recommendation.status}`}>
        <StatusIcon size={22} />
        <strong>{status.label}</strong>
      </div>

      <div className="sp-weights">
        <div>
          <small>Current load</small>
          <strong>{recommendation.currentWeight !== undefined
            ? `${recommendation.currentWeight} kg` : '—'}</strong>
        </div>

        <div>
          <small>Suggested load</small>
          <strong>{recommendation.suggestedWeight !== undefined
            ? `${recommendation.suggestedWeight} kg` : '—'}</strong>
        </div>
      </div>

      {recommendation.change !== undefined && (
        <span className="tag">+{recommendation.change}% proposed increase</span>
      )}

      <div className="sp-fields">
        <label>Readiness
          <select value={readiness}
            onChange={e => setReadiness(e.target.value as Readiness)}>
            <option value="unknown">Select...</option>
            <option value="ready">Recovered & ready</option>
            <option value="tired">Fatigued / sore</option>
            <option value="pain">Pain or discomfort</option>
          </select>
        </label>

        <label>Match or demanding team session nearby?
          <select value={match} onChange={e => setMatch(e.target.value)}>
            <option value="">Select...</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </label>

        <label>Good technique throughout?
          <select value={technique} onChange={e => setTechnique(e.target.value)}>
            <option value="">Select...</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </label>

        <label>Available increment (kg)
          <input type="number" min="0" step="0.1"
            placeholder="e.g. 0.5"
            value={increment}
            onChange={e => setIncrement(e.target.value)} />
        </label>
      </div>

      <div className="sp-reasons">
        {recommendation.reasons.map((reason, i) => (
          <span key={i}>• {reason}</span>
        ))}
      </div>

      <small className="muted">
        Recommendation only. No automatic changes to your training plan.
      </small>
    </section>
  );
}