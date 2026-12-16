// @fragmento do App() — render: rodapé (cadeado do admin), loading; fecha o return e a function App(). Antes: 08-cotacao.part.jsx | depois: src/main.jsx. Não é JS válido sozinho: tools/montar.js junta na ordem de src/manifest.json (esta linha é descartada).
      {/* RODAPÉ */}
      <footer className="site-footer">
        <div className="footer-disclaimer">
          <strong>⚠️ AVISO IMPORTANTE</strong><br/>
          Todos os produtos são destinados exclusivamente para fins de pesquisa científica.<br/>
          <strong>NÃO destinados ao consumo humano ou animal.</strong> Não constituem medicamentos,<br/>
          suplementos alimentares ou produtos terapêuticos. O uso é de total responsabilidade do comprador.<br/>
          Consulte sempre um profissional de saúde habilitado.
        </div>
        <div style={{marginBottom:14,fontFamily:"'Space Mono',monospace",fontSize:"0.65rem",color:"var(--muted)"}}>
          📧 <a href="mailto:admin@vanguardpep.com" style={{color:"var(--accent)",textDecoration:"none",opacity:0.85}}>admin@vanguardpep.com</a>
          <span style={{margin:"0 10px",opacity:0.3}}>·</span>
          <a href={`https://wa.me/${cleanWaPhone(siteSettings.whatsapp)}`} target="_blank" rel="noopener noreferrer" style={{color:"var(--accent)",textDecoration:"none",opacity:0.85}}>💬 WhatsApp</a>
        </div>
        <div className="footer-links">
          <a className="footer-link" href="#" onClick={e=>{e.preventDefault();setLegalModal('privacy');}}>Política de Privacidade</a>
          <a className="footer-link" href="#" onClick={e=>{e.preventDefault();setLegalModal('terms');}}>Termos de Uso</a>
          <a className="footer-link" href="#" onClick={e=>{e.preventDefault();setLegalModal('research');}}>Research Use Only</a>
          <a className="footer-link" href={`https://wa.me/${cleanWaPhone(siteSettings.whatsapp)}`} target="_blank" rel="noopener noreferrer">Contato</a>
        </div>
        <div className="footer-copy">© {new Date().getFullYear()} Vanguard Labs · vanguardpep.com</div>
      </footer>

      {/* ── LOADING OVERLAY ── */}
      {isLoading && !showWelcome && (
        <div className="loading-overlay">
          <div className="loading-logo">VANGUARD</div>
          <div className="loading-spinner"></div>
          <div className="loading-text">Carregando produtos...</div>
        </div>
      )}

      </>}
    </div>
  );
}

