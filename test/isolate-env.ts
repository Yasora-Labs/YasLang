// Tests make their own temporary collections; one named by the shell would otherwise win and be written to.
for (const name of ["ETUDE_DB", "ETUDE_HOME", "ETUDE_PORT", "ETUDE_REMOTE"]) delete process.env[name];
