import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import {
  BigNumber,
  Button,
  Card,
  Screen,
  SectionHeader,
  Segmented,
  Sheet,
  TextField,
} from '../../../src/design-system/components';
import { Icon } from '../../../src/design-system/Icon';
import { Logo } from '../../../src/design-system/Logo';
import {
  useTheme,
  type ThemePreference,
} from '../../../src/design-system/theme';
import { fonts, space, type } from '../../../src/design-system/tokens';
import { shortDate } from '../../../src/shared/dates';
import { signOut, useAuth } from '../../../src/features/auth/AuthProvider';
import { formatKg } from '../../../src/features/workouts/stats';
import {
  clearWorkoutCache,
  useWorkouts,
} from '../../../src/features/workouts/WorkoutProvider';

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
  { value: 'system', label: 'Sistema' },
];

export default function Perfil() {
  const { colors, preference, setPreference } = useTheme();
  const { user } = useAuth();
  const w = useWorkouts();
  const [weighing, setWeighing] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const weights = [...w.weights].sort((a, b) => b.date.localeCompare(a.date));
  const latest = weights[0];

  const openWeigh = () => {
    setText(latest ? String(latest.weightKg).replace('.', ',') : '');
    setError(null);
    setWeighing(true);
  };

  const save = async () => {
    const kg = Number(text.replace(',', '.'));
    if (!text.trim() || Number.isNaN(kg) || kg < 30 || kg > 300) {
      setError('Digite um peso entre 30 e 300 kg.');
      return;
    }
    setSaving(true);
    try {
      await w.saveWeight(Math.round(kg * 10) / 10);
      setWeighing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setSaving(false);
    }
  };

  const leave = () =>
    Alert.alert('Sair da conta?', 'Seus dados continuam salvos na nuvem.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: () => {
          if (user) clearWorkoutCache(user.id);
          void signOut();
        },
      },
    ]);

  return (
    <Screen>
      <Text
        accessibilityRole="header"
        style={[type.screenTitle, { color: colors.ink }]}
      >
        Perfil
      </Text>

      <Card
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}
      >
        <Logo size={64} />
        <View style={{ flex: 1 }}>
          <Text style={[type.title, { color: colors.ink, fontSize: 22 }]}>
            {user?.firstName || 'Você'}
          </Text>
          <Text
            numberOfLines={1}
            style={[type.small, { color: colors.inkSecondary }]}
          >
            {user?.email}
          </Text>
        </View>
      </Card>

      <Card style={{ gap: 18 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ gap: 10 }}>
            <Text style={[type.overline, { color: colors.inkSecondary }]}>
              Peso corporal
            </Text>
            <BigNumber
              value={latest ? formatKg(latest.weightKg, false) : '—'}
              unit={latest ? 'kg' : undefined}
            />
            <Text style={[type.small, { color: colors.inkSecondary }]}>
              {latest
                ? `Última pesagem: ${shortDate(latest.date)}`
                : 'Nenhuma pesagem ainda.'}
            </Text>
          </View>
          <Icon name="scale" size={26} color={colors.weight} />
        </View>
        <Button
          label="Registrar peso de hoje"
          icon="plus"
          onPress={openWeigh}
        />
      </Card>

      <View style={{ gap: 10, marginTop: 6 }}>
        <SectionHeader title="Aparência" />
        <Segmented
          label="Tema"
          options={THEMES}
          value={preference}
          onChange={setPreference}
        />
      </View>

      <View style={{ gap: 10, marginVertical: 6 }}>
        <SectionHeader title="Seus números" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {[
            { label: 'fichas', value: w.plans.length },
            { label: 'treinos', value: w.sessions.length },
            { label: 'séries', value: w.sets.length },
          ].map((n) => (
            <Card key={n.label} style={{ flex: 1, padding: 16, gap: 8 }}>
              <BigNumber value={String(n.value)} size={27} />
              <Text style={[type.small, { color: colors.inkSecondary }]}>
                {n.label}
              </Text>
            </Card>
          ))}
        </View>
      </View>

      <Button
        label="Sair da conta"
        icon="logout"
        variant="danger"
        onPress={leave}
      />
      <Text
        style={[
          type.caption,
          { color: colors.inkSecondary, textAlign: 'center' },
        ]}
      >
        Fotos dos exercícios: free-exercise-db (domínio público).
      </Text>

      <Sheet
        visible={weighing}
        onClose={() => setWeighing(false)}
        title="Peso de hoje"
        footer={
          <Button label="Salvar" onPress={() => void save()} loading={saving} />
        }
      >
        <TextField
          label="Peso em kg"
          value={text}
          onChangeText={(t) => {
            setText(t);
            setError(null);
          }}
          keyboardType="decimal-pad"
          placeholder="Ex.: 96,4"
          autoFocus
          error={error}
          onSubmitEditing={() => void save()}
          style={{
            minHeight: 96,
            textAlign: 'center',
            fontFamily: fonts.display,
            fontSize: 44,
            letterSpacing: -2,
          }}
        />
      </Sheet>
    </Screen>
  );
}
