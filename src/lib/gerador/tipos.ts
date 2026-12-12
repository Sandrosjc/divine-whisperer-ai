export type Cena={narracao:string;descricao_visual:string;duracao_seg:number;legenda:string;imagem?:string;audio?:Blob};
export type Roteiro={titulo:string;cenas:Cena[];provider?:string};
export type Formato="vertical"|"horizontal";
