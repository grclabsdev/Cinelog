import { Body, Container, Head, Heading, Html, Preview, Section, Text } from "@react-email/components";

type Props = { code: string; expiresAt: string; appUrl: string };

// Cores inline: e-mail não lê CSS variables. Espelham os tokens do PRD §18.2.
const c = { bg: "#100F0D", surface: "#171513", text: "#EDE6D8", secondary: "#A39C90", rating: "#F2C230" };

export function AccessApprovedEmail({ code, expiresAt, appUrl }: Props) {
  return (
    <Html lang="pt-BR">
      <Head />
      <Preview>Seu acesso ao CineLog foi aprovado</Preview>
      <Body style={{ backgroundColor: c.bg, fontFamily: "Helvetica, Arial, sans-serif", padding: "24px 0" }}>
        <Container style={{ backgroundColor: c.surface, borderRadius: 12, padding: 32, maxWidth: 480 }}>
          <Heading style={{ color: c.text, fontSize: 22, margin: "0 0 16px" }}>Seu acesso foi aprovado 🎬</Heading>
          <Text style={{ color: c.secondary, fontSize: 15, lineHeight: "22px" }}>
            Entre em {appUrl}/entrar com a sua conta Google e informe o código abaixo. Ele vale até {expiresAt} e só
            pode ser usado uma vez, com este mesmo e-mail.
          </Text>
          <Section style={{ textAlign: "center", margin: "24px 0" }}>
            <Text style={{ color: c.rating, fontSize: 32, letterSpacing: 6, fontFamily: "monospace", fontWeight: 700 }}>
              {code}
            </Text>
          </Section>
          <Text style={{ color: c.secondary, fontSize: 13 }}>
            Se você não pediu acesso ao CineLog, ignore este e-mail.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export function accessApprovedText({ code, expiresAt, appUrl }: Props) {
  return `Seu acesso ao CineLog foi aprovado.\n\nEntre em ${appUrl}/entrar com sua conta Google e informe o código: ${code}\nVálido até ${expiresAt}, uso único, somente para este e-mail.\n\nSe você não pediu acesso, ignore este e-mail.`;
}
