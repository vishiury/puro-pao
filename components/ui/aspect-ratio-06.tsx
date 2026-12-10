import * as React from "react";
import { Plus, Minus, Check } from "lucide-react";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface BakeryProduct {
  id: string;
  cat: "paes" | "bolos" | "salgados" | "cafe";
  catLabel: string;
  name: string;
  description: string;
  img: string;
  alt: string;
  price: number | null;
}

export interface ProductCardAspectRatioProps {
  product: BakeryProduct;
  quantity?: number;
  onAdd?: (id: string) => void;
  onRemove?: (id: string) => void;
  className?: string;
}

const DEFAULT_PRODUCT: BakeryProduct = {
  id: "frances",
  cat: "paes",
  catLabel: "Pães",
  name: "Pão francês",
  description: "Casca crocante e miolo macio, assado ao longo do dia.",
  img: "/assets/img/pao-frances.jpg",
  alt: "Cesta de pães variados da padaria",
  price: null,
};

const formatBRL = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const ProductCardAspectRatio: React.FC<ProductCardAspectRatioProps> = ({
  product = DEFAULT_PRODUCT,
  quantity = 0,
  onAdd,
  onRemove,
  className,
}) => {
  const inCart = quantity > 0;

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-[6px] border bg-cream-warm text-forest transition-colors duration-300",
        inCart
          ? "border-rose ring-1 ring-rose"
          : "border-cream/20 hover:border-cream/45",
        className
      )}
    >
      <AspectRatio
        ratio={4 / 5}
        className="relative overflow-hidden bg-cream-muted"
      >
        <img
          src={product.img}
          alt={product.alt}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
        />
        {inCart && (
          <Badge
            variant="default"
            className="absolute right-2.5 top-2.5 gap-1 bg-forest-deep/90 text-cream backdrop-blur-sm"
          >
            <Check className="h-3 w-3 text-rose" aria-hidden="true" />
            {quantity} {quantity === 1 ? "no cesto" : "no cesto"}
          </Badge>
        )}
      </AspectRatio>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-rose-ink">
          {product.catLabel}
        </span>
        <h3 className="font-serif text-xl font-bold leading-tight tracking-[-0.015em] text-forest">
          {product.name}
        </h3>
        <p className="text-sm font-light leading-relaxed text-forest/75">
          {product.description}
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-forest/10 pt-3">
          <span className="font-serif text-sm font-semibold text-forest">
            {product.price != null ? formatBRL(product.price) : "Sob consulta"}
          </span>

          {inCart ? (
            <div className="inline-flex items-center gap-1 rounded-[4px] border border-forest/20 bg-cream px-1 py-0.5">
              <button
                type="button"
                onClick={() => onRemove?.(product.id)}
                aria-label={`Tirar ${product.name}`}
                className="grid h-8 w-8 place-items-center rounded-[3px] text-forest transition-colors hover:bg-forest/10"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <output
                aria-live="polite"
                className="min-w-[2ch] text-center text-sm font-medium text-forest"
              >
                {quantity}
              </output>
              <button
                type="button"
                onClick={() => onAdd?.(product.id)}
                aria-label={`Adicionar ${product.name}`}
                className="grid h-8 w-8 place-items-center rounded-[3px] bg-forest text-cream transition-colors hover:bg-forest-deep"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAdd?.(product.id)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-forest/25 bg-transparent px-3 text-xs font-medium uppercase tracking-[0.14em] text-forest transition-colors hover:border-forest hover:bg-forest hover:text-cream"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Adicionar
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export default ProductCardAspectRatio;
