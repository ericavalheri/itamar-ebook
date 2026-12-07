export default function AuthorProfile({ variant }: { variant: "footer" | "book" }) {
  const headingId = "author-" + variant + "-title";
  return (
    <section className={"author-profile author-profile--" + variant} aria-labelledby={headingId}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/media/itamar-revoredo-kunert.webp" width={320} height={400} loading="lazy" decoding="async" alt="Retrato de Itamar Revoredo Kunert" />
      <div>
        <p className="author-profile__label">Sobre o autor</p>
        <h2 id={headingId}>Itamar Revoredo Kunert</h2>
        <p>Administrador, professor, perito judicial e autor da coleção Honestamente Itamar.</p>
        <details>
          <summary>Conheça a trajetória do autor</summary>
          <dl>
            <dt><strong>Experiência industrial e executiva</strong></dt>
            <dd>Mais de duas décadas na Companhia Siderúrgica Paulista (COSIPA), em Cubatão (SP), com atuação em produção, qualidade, auditoria, vendas, meio ambiente e administração.</dd>
            <dt><strong>Docência e formação profissional</strong></dt>
            <dd>Foi professor universitário por 26 anos na UNIMONTE, em Santos (SP), e capacitou mais de 30 mil profissionais em cursos de perícia judicial em 23 estados e no Distrito Federal.</dd>
            <dt><strong>Experiência judicial</strong></dt>
            <dd>Atuação em perícia, arbitragem, cálculos trabalhistas e processos judiciais, com experiência como juiz classista e perito judicial.</dd>
            <dt><strong>Liderança sindical no Brasil e no exterior</strong></dt>
            <dd>Preside a CNPL, a FEBRAD e o SINASA. Tem atuação no Fórum Sindical dos Trabalhadores (FST) e em articulação sindical internacional na CSA e na CSI.</dd>
            <dt><strong>Consultoria empresarial</strong></dt>
            <dd>Atua em planejamento, gestão de pessoas, produtividade, negociação, reorganização administrativa e implantação de metas de equipes.</dd>
          </dl>
        </details>
        {variant === "book" && <>
          <p>Itamar atua na representação e na valorização profissional de administradores e tecnólogos, com trajetória na FEBRAD e no SINASA. Idealizou um curso de perícia judicial para administradores, promovido pelas duas entidades.</p>
          <p>A proposta da coleção é aproximar as regras trabalhistas de situações concretas: abrir o holerite, entender o que foi lançado e saber quais perguntas fazer quando a conta não estiver clara.</p>
          <p><a href="https://csb.org.br/noticias/curso-de-pericia-judicial-para-administradores-amplia-o-campo-de-atuacao-da-categoria">Conheça a iniciativa de formação da FEBRAD e do SINASA</a></p>
        </>}
      </div>
    </section>
  );
}
