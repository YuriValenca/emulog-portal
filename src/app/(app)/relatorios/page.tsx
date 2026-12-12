'use client';

import { useMemo, useState } from 'react';
import { useAppAuth } from '@/hooks/useAppAuth';
import { useCaminhoes } from '@/hooks/cadastro/useCaminhoes';
import { rotuloCaminhao } from '@/helpers/rotuloCaminhao';
import { useOperadores } from '@/hooks/cadastro/useOperadores';
import { useClientes } from '@/hooks/cadastro/useClientes';
import { useFogosDoRelatorio, type IntervaloDoRelatorio } from '@/hooks/relatorios/useFogosDoRelatorio';
import { IntervaloDeDatas } from '@/components/ui/IntervaloDeDatas/IntervaloDeDatas';
import { dataLocalISO } from '@/helpers/dataLocal';
import { MultiSelect } from '@/components/ui/Multiselect/Multiselect';
import { Spinner } from '@/components/ui/Spinner/Spinner';
import type { Projeto } from '@/schemas/projeto';
import { RelatoriosDeFogos } from './components/RelatoriosDeFogos';
import styles from './page.module.scss';

const DIAS_PADRAO = 30;

function intervaloPadrao(): IntervaloDoRelatorio {
  const hoje = new Date();
  const inicio = new Date(hoje);
  inicio.setDate(hoje.getDate() - DIAS_PADRAO);
  return { inicio: dataLocalISO(inicio), fim: dataLocalISO(hoje) };
}

interface FiltrosDeFogo {
  caminhaoIds: string[];
  operadorIds: string[];
  clienteIds: string[];
}

const contem = (ids: string[], id: string | undefined) => ids.length === 0 || (id !== undefined && ids.includes(id));

function passaFiltros(projeto: Projeto, filtros: FiltrosDeFogo): boolean {
  const info = projeto.informacoesOperacao;
  return contem(filtros.caminhaoIds, info?.caminhao?.id)
    && contem(filtros.clienteIds, projeto.cliente?.id)
    && (filtros.operadorIds.length === 0 || (info?.equipe ?? []).some((membro) => filtros.operadorIds.includes(membro.id)));
}

const opcoes = <T extends { id: string }>(itens: T[], rotulo: (item: T) => string) =>
  itens.map((item) => ({ value: item.id, label: rotulo(item) }));

export default function RelatoriosPage() {
  const { companyId, isSuperadmin } = useAppAuth();
  const { itens: caminhoes } = useCaminhoes(companyId);
  const { itens: operadores } = useOperadores(companyId);
  const { itens: clientes } = useClientes(companyId);

  const [intervalo, setIntervalo] = useState<IntervaloDoRelatorio>(intervaloPadrao);
  const [filtros, setFiltros] = useState<FiltrosDeFogo>({ caminhaoIds: [], operadorIds: [], clienteIds: [] });

  const { fogos, isLoading, isError, intervaloValido } = useFogosDoRelatorio(companyId, intervalo);
  const visiveis = useMemo(() => fogos.filter((fogo) => passaFiltros(fogo, filtros)), [fogos, filtros]);

  const alterarFiltro = (campo: keyof FiltrosDeFogo) => (ids: string[]) => setFiltros((atuais) => ({ ...atuais, [campo]: ids }));

  if (isSuperadmin && !companyId) {
    return (
      <div className={styles.container}>
        <p className={styles.empty}>Selecione uma empresa no topo da página para gerar relatórios.</p>
      </div>
    );
  }

  const estadoDosFogos = !intervaloValido
    ? 'Escolha uma data inicial anterior à final.'
    : isError
      ? 'Não foi possível carregar os fogos do período.'
      : null;

  return (
    <div className={styles.container}>
      <div className={styles.filtros}>
        <IntervaloDeDatas id="relatorio-data" intervalo={intervalo} onChange={setIntervalo} rotuloInicio="Fogos de" />
        <MultiSelect label="UMB" placeholder="Todas" values={filtros.caminhaoIds} onValuesChange={alterarFiltro('caminhaoIds')}
          options={opcoes(caminhoes, rotuloCaminhao)} size="sm" width={180} />
        <MultiSelect label="Operadores" placeholder="Todos" values={filtros.operadorIds} onValuesChange={alterarFiltro('operadorIds')}
          options={opcoes(operadores, (o) => o.nome)} size="sm" width={180} searchable />
        <MultiSelect label="Cliente" placeholder="Todos" values={filtros.clienteIds} onValuesChange={alterarFiltro('clienteIds')}
          options={opcoes(clientes, (c) => c.nome)} size="sm" width={180} searchable />
      </div>

      {estadoDosFogos ? (
        <p className={styles.empty}>{estadoDosFogos}</p>
      ) : isLoading ? (
        <div className={styles.loadingRow}>
          <Spinner />
        </div>
      ) : (
        <RelatoriosDeFogos fogos={visiveis} />
      )}
    </div>
  );
}
