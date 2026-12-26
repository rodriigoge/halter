import { useRef, useState } from 'react';
import { Text, View, type TextInput } from 'react-native';
import { BodyMap } from '../src/design-system/BodyMap';
import {
  Button,
  Fade,
  Screen,
  TextField,
} from '../src/design-system/components';
import { Logo } from '../src/design-system/Logo';
import { useColors } from '../src/design-system/theme';
import { space, type } from '../src/design-system/tokens';
import {
  signInWithEmail,
  signInWithGoogle,
} from '../src/features/auth/AuthProvider';
import type { MuscleGroup } from '../src/features/exercises/catalog';

const BODY = new Set<MuscleGroup>([
  'peito',
  'ombros',
  'biceps',
  'abdomen',
  'costas',
  'triceps',
]);

// Same account as Ritmo and Contta. There is no sign-up screen.
export default function SignIn() {
  const colors = useColors();
  const [busy, setBusy] = useState<'google' | 'email' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showEmail, setShowEmail] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const passwordRef = useRef<TextInput>(null);

  async function run(kind: 'google' | 'email', action: () => Promise<unknown>) {
    setBusy(kind);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível entrar.');
    } finally {
      setBusy(null);
    }
  }

  const submitEmail = () => {
    if (!email.trim() || !password) {
      setError('Preencha e-mail e senha.');
      return;
    }
    void run('email', () => signInWithEmail(email, password));
  };

  return (
    <Screen withTabBar={false} contentStyle={{ flexGrow: 1 }}>
      <View style={{ height: 300, overflow: 'hidden' }}>
        <BodyMap selected={BODY} width={150} gap={6} />
        <Fade color={colors.canvas} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Logo size={56} />
        <Text
          accessibilityRole="header"
          style={[
            type.screenTitle,
            { color: colors.ink, fontSize: 46, lineHeight: 54 },
          ]}
        >
          Halter
        </Text>
      </View>
      <Text
        style={[
          type.body,
          { color: colors.inkSecondary, fontSize: 17, lineHeight: 25 },
        ]}
      >
        Monte suas fichas, registre as cargas e acompanhe a evolução.
      </Text>
      <View style={{ flex: 1 }} />
      {showEmail ? (
        <View style={{ gap: space.md }}>
          <TextField
            label="E-mail"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />
          <TextField
            ref={passwordRef}
            label="Senha"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="current-password"
            returnKeyType="go"
            onSubmitEditing={submitEmail}
          />
          <Button
            label="Entrar"
            loading={busy === 'email'}
            onPress={submitEmail}
          />
        </View>
      ) : null}
      {error ? (
        <Text
          accessibilityRole="alert"
          style={[type.small, { color: colors.danger }]}
        >
          {error}
        </Text>
      ) : null}
      <View style={{ gap: space.md }}>
        <Button
          label="Entrar com Google"
          variant={showEmail ? 'outline' : 'primary'}
          loading={busy === 'google'}
          disabled={busy === 'email'}
          onPress={() => void run('google', signInWithGoogle)}
        />
        {!showEmail ? (
          <Button
            label="Entrar com e-mail"
            variant="outline"
            disabled={busy !== null}
            onPress={() => setShowEmail(true)}
          />
        ) : null}
      </View>
    </Screen>
  );
}
