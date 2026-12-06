package frontendconfig

import (
	"errors"
	"fmt"
	"strings"
	"testing"

	"github.com/ostendorf-cloud/govue/operator"
)

// refused walks err, through joins and wraps, and returns the rule of every
// variable the operator package refused.
func refused(err error) map[string]error {
	got := map[string]error{}
	collect(err, got)
	return got
}

// collect records the first FieldError on err's chain with errors.As, then
// descends into every child. A join holds many, so the descent reaches each one
// and records it in turn. Recording the same variable twice is harmless.
func collect(err error, got map[string]error) {
	if err == nil {
		return
	}
	var fe *operator.FieldError
	if errors.As(err, &fe) {
		got[fe.Variable] = fe.Err
	}
	if joined, ok := err.(interface{ Unwrap() []error }); ok {
		for _, child := range joined.Unwrap() {
			collect(child, got)
		}
	} else if wrapped, ok := err.(interface{ Unwrap() error }); ok {
		collect(wrapped.Unwrap(), got)
	}
}

func TestLoadReadsTheOperator(t *testing.T) {
	t.Parallel()

	values := operatorEnv()
	values["OPERATOR_COUNTRY"] = "Exampleland"
	values["OPERATOR_PHONE"] = "+00 000 0000000"
	values["OPERATOR_VAT_ID"] = "XX000000000"

	cfg, err := Load(bareEnv(values))
	if err != nil {
		t.Fatalf("Load() error = %v, want nil", err)
	}
	want := operator.Operator{
		Name:       "Example Operator",
		Street:     "Example Street 1",
		PostalCode: "12345",
		City:       "Exampletown",
		Email:      "operator@example.test",
		Country:    "Exampleland",
		Phone:      "+00 000 0000000",
		VATID:      "XX000000000",
	}
	if cfg.Operator != want {
		t.Error("Operator differs from the fixture, want every variable read into its field")
	}
}

func TestLoadLeavesAnOptionalOperatorValueEmpty(t *testing.T) {
	t.Parallel()

	cfg, err := Load(bareEnv(operatorEnv()))
	if err != nil {
		t.Fatalf("Load() error = %v, want nil", err)
	}
	if o := cfg.Operator; o.Country != "" || o.Phone != "" || o.VATID != "" {
		t.Error("an unset optional operator variable is not empty")
	}
}

func TestLoadRefusesAnIncompleteOperator(t *testing.T) {
	t.Parallel()

	for _, variable := range []string{
		"OPERATOR_NAME",
		"OPERATOR_STREET",
		"OPERATOR_POSTAL_CODE",
		"OPERATOR_CITY",
		"OPERATOR_EMAIL",
	} {
		t.Run("missing "+variable, func(t *testing.T) {
			t.Parallel()
			values := operatorEnv()
			delete(values, variable)

			_, err := Load(bareEnv(values))
			if !errors.Is(err, operator.ErrRequired) {
				t.Fatalf("Load() error = %v, want operator.ErrRequired", err)
			}
			if got := refused(err); len(got) != 1 || !errors.Is(got[variable], operator.ErrRequired) {
				t.Errorf("refused variables = %v, want only %s", got, variable)
			}
		})
	}

	t.Run("nothing set reports all five at once", func(t *testing.T) {
		t.Parallel()
		_, err := Load(bareEnv(nil))
		if got := refused(err); len(got) != 5 {
			t.Errorf("refused %d variables, want the five required ones: %v", len(got), got)
		}
	})
}

func TestLoadRefusesAPlaceholderOperator(t *testing.T) {
	t.Parallel()

	for name, value := range map[string]string{
		"bracketed text": "[Postal address]",
		"todo":           "TODO",
		"change me":      "change me",
	} {
		t.Run(name, func(t *testing.T) {
			t.Parallel()
			values := operatorEnv()
			values["OPERATOR_STREET"] = value

			_, err := Load(bareEnv(values))
			if !errors.Is(err, operator.ErrPlaceholder) {
				t.Fatalf("Load() error = %v, want operator.ErrPlaceholder", err)
			}
		})
	}
}

func TestLoadRefusesAnInvalidOperatorEmail(t *testing.T) {
	t.Parallel()

	values := operatorEnv()
	values["OPERATOR_EMAIL"] = "not an address"

	_, err := Load(bareEnv(values))
	if !errors.Is(err, operator.ErrInvalidEmail) {
		t.Fatalf("Load() error = %v, want operator.ErrInvalidEmail", err)
	}
}

func TestLoadNeverQuotesAnOperatorValue(t *testing.T) {
	t.Parallel()

	values := operatorEnv()
	values["OPERATOR_STREET"] = "[Fixture street value]"
	values["OPERATOR_PHONE"] = strings.Repeat("9", operator.MaxFieldLength+1)

	_, err := Load(bareEnv(values))
	if err == nil {
		t.Fatal("Load() error = nil, want a refusal")
	}
	for _, leaked := range []string{"Fixture street value", values["OPERATOR_PHONE"], "Example Operator"} {
		if strings.Contains(err.Error(), leaked) {
			t.Errorf("Load() error quotes an operator value: %v", err)
		}
	}
}

func TestOperatorStaysOutOfALog(t *testing.T) {
	t.Parallel()

	cfg, err := Load(bareEnv(operatorEnv()))
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if out := fmt.Sprintf("%v %+v", cfg.Operator, cfg.Operator); strings.Contains(out, "Example") {
		t.Errorf("printing the Operator shows a value: %s", out)
	}
}
