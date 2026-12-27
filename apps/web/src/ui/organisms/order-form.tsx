import { MEASUREMENTS, orderSchema } from "@sincro/schemas";
import { useRef, useState, type ChangeEvent, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import { Link, useNavigate } from "react-router";
import { toSaveFailure, useSaveOrder, type SaveFailure } from "../../application/use-save-order";
import { toFieldErrors, type FieldErrors } from "../../domain/field-errors";
import { formatCents } from "../../domain/format";
import { MEASUREMENT_LABELS } from "../../domain/measurements";
import { readBalanceCents, readOrderForm } from "../../domain/order-form";
import { toSearchParams } from "../../domain/order-query";
import { Button } from "../atoms/button";
import { FormField } from "../molecules/form-field";

interface Failure extends SaveFailure {
  // El de ese envío: el campo puede cambiar después.
  customerName: string;
}

// Quien envía con Enter desde un campo de arriba no vería el aviso, y podría guardar dos veces.
function showInView(notice: HTMLElement | null): void {
  notice?.scrollIntoView({ block: "nearest" });
}

// Sus enlaces se abren en otra pestaña: salir del formulario perdería lo escrito.
function FailureNotice({ failure }: { failure: Failure }) {
  const search = toSearchParams({ status: undefined, q: failure.customerName, page: 1 }).toString();

  return (
    <div ref={showInView} role="alert" className="notice notice--error">
      {failure.isUnconfirmed ? (
        <>
          <p>No pudimos confirmar si el pedido se creó. Búscalo en tus pedidos antes de guardar otra vez</p>
          <Link to={{ pathname: "/pedidos", search }} target="_blank">
            Buscar el pedido en otra pestaña
          </Link>
        </>
      ) : (
        <>
          <p>{failure.message}</p>
          {failure.needsLogin && (
            <Link to="/login" target="_blank">
              Iniciar sesión en otra pestaña
            </Link>
          )}
        </>
      )}
    </div>
  );
}

interface OrderFormProps {
  // El listado del que se vino, con sus filtros.
  returnPath: string;
}

export function OrderForm({ returnPath }: OrderFormProps) {
  const saveOrder = useSaveOrder();
  const navigate = useNavigate();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<Failure | null>(null);
  const [balanceCents, setBalanceCents] = useState<number | null>(null);
  // Una referencia y no isPending, que cambia un instante después: dos envíos seguidos crearían dos
  // pedidos. Solo la libera un fallo: tras un éxito, el formulario sigue en pantalla hasta que
  // aparece la ficha.
  const isSaving = useRef(false);

  // Único camino para mostrar errores, los detecte el formulario o la API: así no pueden verse
  // distinto. Devuelve false si ninguno es de un campo visible.
  function showErrors(form: HTMLFormElement, newErrors: FieldErrors): boolean {
    // Los errores se escriben antes de mover el foco, para que el lector de pantalla los lea.
    flushSync(() => setErrors(newErrors));
    const firstInvalid = form.querySelector<HTMLElement>("[aria-invalid=true]");
    firstInvalid?.focus();
    return firstInvalid !== null;
  }

  function handleChange(event: ChangeEvent<HTMLFormElement>): void {
    setBalanceCents(readBalanceCents(new FormData(event.currentTarget)));
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (isSaving.current) return;

    // El aviso del envío anterior ya no corresponde a lo que está escrito.
    setFailure(null);
    const form = event.currentTarget;
    const result = orderSchema.safeParse(readOrderForm(new FormData(form)));
    if (!result.success) {
      showErrors(form, toFieldErrors(result.error));
      return;
    }

    setErrors({});
    isSaving.current = true;
    const { customerName } = result.data;
    // Aquí y no en useSaveOrder: estas funciones no se ejecutan si se salió del formulario, y a quien
    // canceló no hay que llevarlo a la ficha.
    saveOrder.mutate(result.data, {
      // replace: «Atrás» no debe volver a un formulario que se podría enviar otra vez.
      onSuccess: ({ id }) => navigate(`/pedidos/${id}`, { replace: true, state: { from: returnPath, notice: "Pedido creado" } }),
      onError: (error) => {
        isSaving.current = false;
        const newFailure = toSaveFailure(error);
        if (!showErrors(form, newFailure.fieldErrors)) setFailure({ ...newFailure, customerName });
      },
    });
  }

  return (
    // noValidate y onSubmit, por los mismos motivos que en el login. autoComplete="off": el navegador
    // propondría los datos de quien usa el taller, y no los del cliente.
    <form noValidate autoComplete="off" onSubmit={handleSubmit} onChange={handleChange} className="order-form">
      <FormField label="Cliente" name="customerName" error={errors.customerName} />
      <FormField label="Teléfono" name="customerPhone" type="tel" error={errors.customerPhone} />
      <FormField label="Prenda" name="garment" error={errors.garment} />
      <FormField label="Fecha de entrega" name="dueDate" type="date" error={errors.dueDate} />

      <fieldset className="order-form__measurements">
        <legend>Medidas en centímetros (opcional)</legend>
        {MEASUREMENTS.map((measurement) => {
          const name = `measurements.${measurement}`;
          // Texto y no type="number": con «abc», el navegador entregaría un texto vacío y la medida se
          // perdería sin avisar. Lo mismo vale para los importes.
          return (
            <FormField key={name} label={MEASUREMENT_LABELS[measurement]} name={name} inputMode="decimal" error={errors[name]} />
          );
        })}
      </fieldset>

      <FormField label="Total en soles" name="total" inputMode="decimal" error={errors.total} />
      <FormField label="Adelanto en soles" name="deposit" inputMode="decimal" error={errors.deposit} />
      {/* Sin región que lo anuncie: se leería con cada cifra. */}
      <p className="order-form__balance">
        Saldo: {balanceCents === null ? "se calcula con el total y el adelanto" : formatCents(balanceCents)}
      </p>
      <FormField multiline label="Notas (opcional)" name="notes" error={errors.notes} />

      {/* Junto al botón, que es donde suele estar la vista de quien envía. */}
      {failure && <FailureNotice failure={failure} />}
      <div className="order-form__actions">
        {/* aria-disabled y no disabled, que quitaría el foco del botón durante el envío. */}
        <Button type="submit" aria-disabled={saveOrder.isPending}>
          Crear pedido
        </Button>
        <Link to={returnPath} className="button button--secondary">
          Cancelar
        </Link>
      </div>
      {/* Fuera del botón: al enviar con Enter el foco está en un campo, y su texto no se leería. */}
      <p role="status">{saveOrder.isPending && "Guardando…"}</p>
    </form>
  );
}
