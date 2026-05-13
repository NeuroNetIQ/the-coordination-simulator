import FirstCoordinationSimulator from '@/src/features/first-coordination/FirstCoordinationSimulator';

export const metadata = {
  title: 'The First Coordination Simulator',
  description:
    'A public interactive companion experience showing how nodes form edges, edges form coordination, coordination forms hierarchy, and distributed intelligence begins the inversion.',
};

export default function FirstCoordinationSimulatorPage() {
  return <FirstCoordinationSimulator />;
}
