const SITE_URL = 'https://puro-pao.vercel.app';

const homeMarkdown = `# Puro Pão

> Padaria artesanal e confeitaria de bairro em Passa e Fica, Rio Grande do Norte, Brasil.

A Puro Pão é uma padaria e confeitaria local com pães frescos, café da manhã, bolos, doces, salgados e encomendas. A primeira fornada de segunda a sábado sai às 5h30. O site apresenta o endereço, os horários e os canais de contato em formato que pode ser lido sem JavaScript.

## Quando escolher a Puro Pão

Procure a Puro Pão quando precisar de pão fresco, café da manhã, confeitaria ou salgados em Passa e Fica, RN. Para fazer uma encomenda, ligue diretamente para a padaria pelo telefone indicado abaixo. Não há checkout, catálogo de produtos com estoque em tempo real ou API de pedidos neste site; confirme disponibilidade, preço e prazo diretamente com a equipe.

## Endereço e horários

Rua Genival Barbosa de Souza, 207, Centro, Passa e Fica, Rio Grande do Norte, CEP 59218-000.

- Segunda a sábado: 05:30–10:00 e 14:00–19:00.
- Domingo: 05:30–10:00.

## Contato

- Telefone e encomendas: [(84) 98622-4535](tel:+5584986224535)
- Instagram: [@padariapuropao](https://instagram.com/padariapuropao)
- Como chegar: [Abrir endereço no Google Maps](https://www.google.com/maps/search/?api=1&query=Puro+P%C3%A3o+Padaria+Passa+e+Fica+RN)

## Páginas e arquivos

- [Sobre a Puro Pão](${SITE_URL}/about)
- [Contato e localização](${SITE_URL}/contact)
- [Aviso de privacidade](${SITE_URL}/privacy)
- [Mapa XML do site](${SITE_URL}/sitemap.xml)
- [Instruções para agentes](${SITE_URL}/llms.txt)
`;

function notFoundMarkdown() {
  return `# Página não encontrada

O endereço solicitado não existe neste site. Confira o mapa do site ou volte à página inicial.

- [Mapa do site](${SITE_URL}/sitemap.xml)
- [Início](${SITE_URL}/)
`;
}

function wantsMarkdown(acceptHeader = '') {
  return String(acceptHeader)
    .split(',')
    .some((item) => {
      const [mediaType, ...parameters] = item.trim().split(';');
      if (mediaType.trim().toLowerCase() !== 'text/markdown') return false;
      const quality = parameters.map((parameter) => parameter.trim()).find((parameter) => /^q=/i.test(parameter));
      return !quality || Number(quality.slice(2)) > 0;
    });
}

module.exports = { homeMarkdown, notFoundMarkdown, wantsMarkdown };
