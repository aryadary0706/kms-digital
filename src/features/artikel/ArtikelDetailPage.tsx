import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { ArrowLeft } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import { SkeletonText } from '../../components/ui/Skeleton';
import { useArtikelDetail } from '../../queries/useArtikelQueries';
import { sanitizeHtml } from '../../utils/sanitize';
import { artikelImageUrl } from '../../utils/artikelImageUrl';

export default function ArtikelDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: artikel, isLoading } = useArtikelDetail(id);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const title = artikel?.judul ?? artikel?.title ?? 'Artikel';
  const content = artikel?.content ?? artikel?.isi ?? '';
  const coverSrc = artikelImageUrl(artikel?.image);
  const coverFailed = coverSrc !== null && failedSrc === coverSrc;

  return (
    <div className="min-h-screen bg-neutral-50">
      <PageHeader
        title={isLoading ? 'Memuat...' : title}
        subtitle={
          artikel?.created_at ? dayjs(artikel.created_at).format('DD MMMM YYYY') : undefined
        }
      />

      <div className="px-4 py-6 max-w-reading mx-auto">
        <Button
          variant="ghost"
          size="sm"
          leadingIcon={<ArrowLeft size={16} strokeWidth={1.75} />}
          onClick={() => navigate(-1)}
          className="mb-4"
        >
          Kembali
        </Button>

        {isLoading ? (
          <div className="bg-white p-[25px] rounded-default border border-light-ash">
            <SkeletonText lines={6} />
          </div>
        ) : (
          <>
            {coverSrc && !coverFailed && (
              <div className="w-full aspect-[16/9] mb-[17px] rounded-default overflow-hidden bg-polar-mist border border-light-ash">
                <img
                  src={coverSrc}
                  alt={title}
                  className="w-full h-full object-cover"
                  onError={() => setFailedSrc(coverSrc)}
                />
              </div>
            )}
            <div
              className="bg-white p-[25px] rounded-default border border-light-ash text-base text-deep-slate leading-relaxed overflow-x-auto break-words [&_img]:max-w-full [&_img]:h-auto"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }}
            />
          </>
        )}
      </div>
    </div>
  );
}
