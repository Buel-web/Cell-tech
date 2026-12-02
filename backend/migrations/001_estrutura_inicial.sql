-- Estrutura inicial do banco do Cell Tech (modelo de dados da Macro Entrega 2)

CREATE TABLE loja (
  id        SERIAL PRIMARY KEY,
  nome      TEXT NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE usuario_loja (
  id         SERIAL PRIMARY KEY,
  loja_id    INTEGER NOT NULL REFERENCES loja (id),
  nome       TEXT NOT NULL,
  email      TEXT NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  papel      TEXT NOT NULL CHECK (papel IN ('dono', 'tecnico')),
  criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE cliente (
  id        SERIAL PRIMARY KEY,
  loja_id   INTEGER NOT NULL REFERENCES loja (id),
  nome      TEXT NOT NULL,
  telefone  TEXT NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE conserto (
  id            SERIAL PRIMARY KEY,
  codigo        TEXT NOT NULL UNIQUE,
  loja_id       INTEGER NOT NULL REFERENCES loja (id),
  cliente_id    INTEGER NOT NULL REFERENCES cliente (id),
  marca         TEXT NOT NULL,
  modelo        TEXT NOT NULL,
  defeito       TEXT NOT NULL,
  status_atual  TEXT NOT NULL
    CHECK (status_atual IN ('Recebido', 'Em análise', 'Em conserto', 'Pronto', 'Entregue')),
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX conserto_loja_status_idx ON conserto (loja_id, status_atual);

CREATE TABLE historico_status (
  id          SERIAL PRIMARY KEY,
  conserto_id INTEGER NOT NULL REFERENCES conserto (id),
  status      TEXT NOT NULL
    CHECK (status IN ('Recebido', 'Em análise', 'Em conserto', 'Pronto', 'Entregue')),
  usuario_id  INTEGER NOT NULL REFERENCES usuario_loja (id),
  data_hora   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX historico_conserto_idx ON historico_status (conserto_id);

-- RN04: o histórico só recebe novos registros; nenhum é alterado ou apagado
CREATE FUNCTION historico_status_imutavel() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'historico_status não pode ser alterado nem apagado (RN04)';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER historico_status_imutavel
  BEFORE UPDATE OR DELETE ON historico_status
  FOR EACH ROW EXECUTE FUNCTION historico_status_imutavel();
