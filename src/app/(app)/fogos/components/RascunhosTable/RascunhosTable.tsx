'use client';

import { Eye } from 'lucide-react';
import clsx from 'clsx';
import { ActionsMenu } from '@/components/ui/ActionsMenu/ActionsMenu';
import { diffPercent, densidadeInicialFinalMedia, formatarKg } from '@/lib/fogoUtils';
import {
  amostrasForaDaFaixa, faixaDoProjeto, motivoDoAlerta, statusConformidade, valorForaDaFaixa, type ContextoFaixa,
} from '@/lib/densidade';
import type { ProjetoRascunho } from '@/schemas/projetoRascunho';
import { monitoraDiferencaKg } from '@/lib/avaliarRegra';
import type { RegraDeteccao } from '@/schemas/regraDeteccao';
import { PillDiferenca } from '../PillDiferenca/PillDiferenca';
import { PillConformidade } from '../PillConformidade/PillConformidade';
import styles from './RascunhosTable.module.scss';

const MS_DIA = 24 * 60 * 60 * 1000;

interface RascunhosTableProps {
  rascunhos: ProjetoRascunho[];
  contextoFaixa: ContextoFaixa;
  regras: RegraDeteccao[];
  nomePorUid: Map<string, string>;
  agora: Date;
  fotosPorRascunho: Map<string, number>;
  onSelect: (rascunho: ProjetoRascunho) => void;
}

function rotuloDias(data: Date, agora: Date): string {
  const dias = Math.floor((agora.getTime() - data.getTime()) / MS_DIA);
  if (dias <= 0) return 'hoje';
  if (dias === 1) return 'há 1 dia';
  return `há ${dias} dias`;
}

export default function RascunhosTable({
  rascunhos, contextoFaixa, regras, nomePorUid, agora, fotosPorRascunho, onSelect,
}: RascunhosTableProps) {
  const mostrarDiferenca = monitoraDiferencaKg(regras);

  return (
    <div className={styles.rolagem}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Fogo</th>
            <th>Responsável</th>
            <th>Atualizado</th>
            <th>Cliente</th>
            <th>Produto</th>
            <th>UMB</th>
            <th>Kg prev.</th>
            <th>Kg apl.</th>
            {mostrarDiferenca && <th>Dif.</th>}
            <th>Dens. média</th>
            <th>Fora da faixa</th>
            <th>Furos</th>
            <th>Fotos</th>
            <th>Status</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rascunhos.map((rascunho) => {
            const info = rascunho.informacoesOperacao;
            const dif = diffPercent(info?.kgPrevisto, info?.kgAplicado);
            const { final } = densidadeInicialFinalMedia(rascunho);
            const status = statusConformidade(rascunho, contextoFaixa);
            const mediaFora = final !== null && valorForaDaFaixa(final, faixaDoProjeto(rascunho, contextoFaixa));
            const amostras = amostrasForaDaFaixa(rascunho, contextoFaixa);
            const atualizacao = rascunho.dataAtualizacao.toDate();

            return (
              <tr key={rascunho.id} className={styles.row} onClick={() => onSelect(rascunho)}>
                <td>{rascunho.nomeProjeto || 'Sem nome'}</td>
                <td className={styles.secundario}>{nomePorUid.get(rascunho.uidUsuario) ?? rascunho.uidUsuario}</td>
                <td className={styles.secundario}>
                  {atualizacao.toLocaleDateString('pt-BR')}
                  <span className={styles.desdeAtualizacao}>{rotuloDias(atualizacao, agora)}</span>
                </td>
                <td>{rascunho.cliente?.nome ?? '—'}</td>
                <td className={styles.secundario}>{info?.produto?.nome ?? '—'}</td>
                <td className={styles.secundario}>{info?.caminhao?.placa ?? '—'}</td>
                <td className={clsx(styles.numero, styles.secundario)}>{formatarKg(info?.kgPrevisto)}</td>
                <td className={styles.numero}>{formatarKg(info?.kgAplicado)}</td>
                {mostrarDiferenca && (
                  <td>
                    <PillDiferenca dif={dif} regras={regras} />
                  </td>
                )}
                <td className={clsx(styles.numero, mediaFora && styles.critico)}>
                  {final !== null ? final.toFixed(2) : '—'}
                </td>
                <td className={clsx(styles.numero, amostras.fora > 0 ? styles.critico : styles.secundario)}>
                  {amostras.total > 0 ? `${amostras.fora}/${amostras.total}` : '—'}
                </td>
                <td className={styles.numero}>{rascunho.furos ? rascunho.furos.itens.length : '—'}</td>
                <td className={styles.numero}>{fotosPorRascunho.get(rascunho.id) ?? '—'}</td>
                <td>
                  <PillConformidade status={status} motivo={status === 'crit' ? motivoDoAlerta(rascunho, contextoFaixa) : null} />
                </td>
                <td>
                  <ActionsMenu
                    ariaLabel={`Ações para ${rascunho.nomeProjeto || 'rascunho sem nome'}`}
                    items={[
                      {
                        key: 'ver',
                        label: 'Ver',
                        icon: <Eye size={16} />,
                        onClick: () => onSelect(rascunho),
                      },
                    ]}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
