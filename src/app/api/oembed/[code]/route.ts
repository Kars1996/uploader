import { findEmbed } from '@/lib/embeds/tags';
import { notFound } from '@/lib/server/refused';
import { answerWith } from '@/lib/server/route';

/** Discord reads the author of an embed only from here. */
export const GET = answerWith(async (_request, { code }) => {
  const { embed, text } = (await findEmbed(code!)) ?? notFound();
  const author = text(embed.author);
  const site = text(embed.site);
  return {
    version: '1.0',
    type: 'link',
    ...(author ? { author_name: author } : {}),
    ...(site ? { provider_name: site } : {})
  };
});
