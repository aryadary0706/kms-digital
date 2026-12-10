import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { ArrowLeft, BookOpen } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { SkeletonCard } from '../../components/ui/Skeleton';
import { useArtikelList } from '../../queries/useArtikelQueries';
import ErrorState from '../../components/ui/ErrorState';
import { artikelImageUrl } from '../../utils/artikelImageUrl';

export default function ArtikelList() {
  const navigate = useNavigate();
  const { data: artikel, isLoading, isError, error, refetch } = useArtikelList();
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <div className="min-h-screen bg-faint-fog">
      <PageHeader
        title="Artikel Kesehatan"
        subtitle="Edukasi gizi dan pengasuhan balita"
      />

      <div className="max-w-[720px] mx-auto px-[17px] md:px-[25px] py-[25px]">
        <Button
          variant="ghost"
          size="sm"
          leadingIcon={<ArrowLeft size={16} strokeWidth={1.75} />}
          onClick={() => navigate(-1)}
          className="mb-[17px]"
        >
          Kembali
        </Button>

        {isError && <ErrorState onRetry={() => refetch()} error={error} />}

        {isLoading && !isError && (
          <div className="flex flex-col gap-[13px]">
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
          </div>
        )}

        {!isLoading && !isError && (!artikel || artikel.length === 0) && (
          <Card>
            <div className="flex flex-col items-center gap-[13px] py-[25px] text-graphite">
              <BookOpen size={32} strokeWidth={1.75} />
              <span className="text-body-sm">Belum ada artikel</span>
            </div>
          </Card>
        )}

        <div className="flex flex-col gap-[13px]">
          {(artikel ?? []).map((item) => {
            const coverSrc = artikelImageUrl(item.image);
            const coverKey = `${item.id}:${coverSrc ?? ''}`;
            const coverFailed = Boolean(failedImages[coverKey]);

            return (
              <Card key={item.id} onClick={() => navigate(`/artikel/${item.id}`)}>
                <div className="flex items-center gap-[17px]">
                  <div className="shrink-0 w-[96px] h-[72px] md:w-[128px] md:h-[96px] rounded-default overflow-hidden bg-polar-mist flex items-center justify-center text-graphite">
                    {coverSrc && !coverFailed ? (
                      <img
                        src={coverSrc}
                        alt={item.judul ?? item.title ?? 'Cover artikel'}
                        loading="lazy"
                        className="w-full h-full object-cover"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [coverKey]: true }))
                        }
                      />
                    ) : (
                      <BookOpen size={24} strokeWidth={1.75} aria-hidden />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-heading font-semibold text-deep-slate mb-1 break-words">
                      {item.judul ?? item.title ?? '-'}
                    </div>
                    {item.created_at && (
                      <div className="text-caption text-graphite">
                        {dayjs(item.created_at).format('DD MMMM YYYY')}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
